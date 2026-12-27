const assert = require('node:assert/strict');
const app = require('../src/app');

const server = app.listen(0, async () => {
  const port = server.address().port;

  try {
    const response = await fetch(`http://localhost:${port}/api/health/db`);

    assert.equal(response.status, 200);

    const data = await response.json();
    assert.equal(data.ok, 1);

    console.log('Health test passed');
  } catch (error) {
    console.error('Health test failed:', error);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});