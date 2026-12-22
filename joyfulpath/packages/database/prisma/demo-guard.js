// Stops demo/test data from ever being seeded into a production database.
// Demo seeds create accounts with shared, publicly known passwords.
function assertDemoSeedAllowed(scriptName) {
  if (process.env.NODE_ENV === 'production') {
    console.error(
      `Refusing to run ${scriptName}: it creates demo accounts with shared passwords ` +
        'and must never run with NODE_ENV=production. Use "npm run seed:admin" instead.',
    );
    process.exit(1);
  }
}

module.exports = { assertDemoSeedAllowed };
