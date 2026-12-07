/**
 * @deprecated Import the command library from @kassis/addon-cli.
 * This package re-exports it for one minor.
 */
export type {
  AdkIssue,
  CommandFlags,
  CommandRequest,
  CommandResult,
  IssueSeverity,
  JsonObject,
  JsonValue,
  LogEvent,
  LogListener,
} from '@kassis/addon-cli';
export {
  cliVersion,
  commandResult,
  kadkIssue,
  runCommand,
  startAdkMcpServer,
  configuredDevImage,
  startDevHost,
  devDatabaseHost,
  migrateProject,
  doctorProject,
  hostApiSatisfies,
  parseSemVer,
  checkProject,
  conformanceProject,
  explainProject,
  initProject,
  deployProject,
  packageProject,
  rollbackProject,
  statusProject,
  scaffoldProject,
} from '@kassis/addon-cli';
