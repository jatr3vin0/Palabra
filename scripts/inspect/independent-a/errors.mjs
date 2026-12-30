// WebKit reports a load that was cut off because the page was left as
// "<address> due to access control checks". Everything here is one site,
// where no such check exists: it is no fault of the program.
export const fault = message => !/due to access control checks/.test(message);
