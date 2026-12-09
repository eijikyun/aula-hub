const fs = require('fs');
const path = require('path');
const { rcedit } = require('rcedit');

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return;

  const exeName = `${context.packager.appInfo.productFilename}.exe`;
  const exePath = path.join(context.appOutDir, exeName);
  const icoPath = path.join(context.packager.projectDir, 'build', 'icon.ico');

  if (!fs.existsSync(exePath)) {
    throw new Error(`No encuentro el ejecutable en ${exePath}`);
  }
  if (!fs.existsSync(icoPath)) {
    throw new Error(`No encuentro el icono en ${icoPath}`);
  }

  await rcedit(exePath, {
    icon: icoPath,
    'version-string': {
      ProductName: 'AulaHub',
      FileDescription: 'AulaHub',
      CompanyName: 'Eijikyun',
      OriginalFilename: exeName
    }
  });
};
