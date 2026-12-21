require("dotenv").config();

const isProduction = process.env.NODE_ENV === "production";
const useSSL =
  process.env.DB_SSL === "true" ||
  (isProduction && Boolean(process.env.DATABASE_URL));

const basePool = {
  max: Number(process.env.DB_POOL_MAX || (isProduction ? 5 : 10)),
  min: Number(process.env.DB_POOL_MIN || 0),
  acquire: Number(process.env.DB_POOL_ACQUIRE || 30000),
  idle: Number(process.env.DB_POOL_IDLE || 10000),
  evict: Number(process.env.DB_POOL_EVICT || 15000),
};

const dialectOptions = useSSL
  ? {
      ssl: {
        require: true,
        rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === "true",
      },
    }
  : {};

function buildConfig(envName) {
  const urlEnvMap = {
    development: process.env.DATABASE_URL_DEV || process.env.DATABASE_URL,
    test: process.env.DATABASE_URL_TEST || process.env.DATABASE_URL,
    production: process.env.DATABASE_URL,
  };

  const connectionUrl = urlEnvMap[envName];
  if (connectionUrl) {
    return {
      url: connectionUrl,
      dialect: "postgres",
      logging: false,
    //   logging: envName === "development" ? console.log : false,
      pool: basePool,
      dialectOptions,
      define: {
        underscored: true,
        freezeTableName: true,
      },
    };
  }

  return {
    username: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "",
    database:
      envName === "test"
        ? process.env.DB_NAME_TEST || "filter_x_test"
        : process.env.DB_NAME || "filter_x_db",
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 5432),
    dialect: "postgres",
    // logging: envName === "development" ? console.log : false,
    logging: false,
    pool: basePool,
    dialectOptions,
    define: {
      underscored: true,
      freezeTableName: true,
    },
  };
}

module.exports = {
  development: buildConfig("development"),
  test: buildConfig("test"),
  production: buildConfig("production"),
};