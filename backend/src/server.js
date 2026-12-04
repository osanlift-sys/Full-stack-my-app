let server;
let prisma;
let logger;

function redactSecrets(text) {
  let redacted = text;

  for (const [key, value] of Object.entries(process.env)) {
    if (
      value &&
      /(DATABASE_URL|SECRET|PASSWORD|TOKEN|API_KEY|PRIVATE_KEY|CREDENTIAL)/i.test(key)
    ) {
      redacted = redacted.replaceAll(value, "[REDACTED]");
    }
  }

  return redacted.replace(
    /(postgres(?:ql)?:\/\/)[^\s/@]+@/gi,
    "$1[REDACTED]@"
  );
}

try {
  ({ logger } = await import("./utils/logger.js"));
  const { assertRuntimeConfig, env } = await import("./config/env.js");
  assertRuntimeConfig();
  const [{ default: database }, { default: app }] = await Promise.all([
    import("./config/database.js"),
    import("./app.js"),
  ]);
  prisma = database;
  await prisma.$connect();
  server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, environment: env.NODE_ENV }, "Backend listening");
  });
} catch (error) {
  const errorDetails = error instanceof Error
    ? error.stack || `${error.name}: ${error.message}`
    : String(error);
  console.error(`Backend startup failed:\n${redactSecrets(errorDetails)}`);
  if (logger) {
    logger.fatal(
      { errorName: error instanceof Error ? error.name : "UnknownError" },
      "Backend startup failed."
    );
  }
  if (prisma) {
    await prisma.$disconnect().catch((disconnectError) => {
      logger.error(
        { errorCode: disconnectError.code || disconnectError.name },
        "Database shutdown failed"
      );
    });
  }
  process.exitCode = 1;
}

if (server) {
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
      logger.info({ signal }, "Shutting down backend");
      server.close((error) => {
        if (error) {
          logger.error({ err: error }, "Backend shutdown failed");
          process.exitCode = 1;
        }
        prisma.$disconnect().catch((disconnectError) => {
          logger.error(
            { errorCode: disconnectError.code || disconnectError.name },
            "Database shutdown failed"
          );
          process.exitCode = 1;
        });
      });
    });
  }

  server.on("error", (error) => {
    logger.error({ err: error }, "Backend failed to start");
    process.exitCode = 1;
  });
}
