async function testExport() {
  try {
    const fetch = (await import('node-fetch')).default;
    // Just hitting the export endpoint for comparisonId 1 without auth to see the error.
    // Wait, the export endpoint has authMiddleware! So it will just return 401.
    // We bypassed authMiddleware earlier for POST, but not GET /export.
  } catch (err) {
    console.error(err);
  }
}
testExport();
