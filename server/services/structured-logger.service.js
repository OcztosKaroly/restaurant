function writeStructuredLog(level, event, fields = {}) {
  process.stdout.write(`${JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    service: 'restaurant-backend',
    event,
    ...fields,
  })}\n`);
}

module.exports = { writeStructuredLog };
