const { createServer } = require('node:http');
const { writeStructuredLog } = require('./structured-logger.service');

function createMetricsServer({
  metrics,
  logger = writeStructuredLog,
}) {
  return createServer(async (req, res) => {
    if (req.method !== 'GET' || req.url !== '/metrics') {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found\n');
      return;
    }

    try {
      const body = await metrics.getMetrics();
      res.writeHead(200, {
        'Content-Type': metrics.contentType,
        'Cache-Control': 'no-store',
      });
      res.end(body);
    } catch (error) {
      logger('error', 'metrics_collection_failed', {
        error_type: error instanceof Error ? error.name : 'UnknownError',
      });
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Metrics collection failed\n');
    }
  });
}

module.exports = { createMetricsServer };
