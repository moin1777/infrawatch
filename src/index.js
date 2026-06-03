const express = require('express');
const promClient = require('prom-client');
const app = express();
const port = process.env.PORT || 3000;

// Set up Prometheus Metrics
const collectDefaultMetrics = promClient.collectDefaultMetrics;
const Registry = promClient.Registry;
const register = new Registry();
collectDefaultMetrics({ register });

// Custom Histogram for HTTP Request Latency
const httpRequestDurationMicroseconds = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'code'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10]
});
register.registerMetric(httpRequestDurationMicroseconds);

// Middleware to track request latency
app.use((req, res, next) => {
  const end = httpRequestDurationMicroseconds.startTimer();
  res.on('finish', () => {
    end({
      method: req.method,
      route: req.route ? req.route.path : req.url,
      code: res.statusCode
    });
  });
  next();
});

// Application Endpoints
app.get('/health', (req, res) => res.status(200).json({ status: 'UP' }));

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.get('/users', (req, res) => {
  res.json([{id: 1, name: "Alice"}, {id: 2, name: "Bob"}]);
});

app.get('/slow', (req, res) => {
  setTimeout(() => res.json({ message: "Slow response after 10s" }), 10000);
});

app.get('/crash', (req, res) => {
  console.error("Intentional crash triggered.");
  process.exit(1); // Simulates application crash
});

app.listen(port, () => console.log(`InfraWatch app listening at port ${port}`));