'use strict';
const path = require('node:path');
const { compilePublic } = require('./compile.cjs');

function build(root) {
  compilePublic(root);
  require('./usage-icons.cjs').buildUsageIcons(root);
  console.log('Built the free extension from public source.');
}
module.exports = { build };
if (require.main === module) {
  try { build(path.resolve(__dirname, '..')); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
