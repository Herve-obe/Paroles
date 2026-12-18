@echo off
rem Lance Paroles-serveur (mode serveur local, lot 7).
rem Double-cliquez sur ce fichier ; gardez la fenetre ouverte pendant l emission.
rem Il utilise node.exe place a cote de ce fichier, sinon Node.js installe sur le PC.
cd /d "%~dp0"
if exist "%~dp0node.exe" (
  "%~dp0node.exe" "%~dp0serveur\paroles-serveur.js" %*
) else (
  node "%~dp0serveur\paroles-serveur.js" %*
)
if errorlevel 1 (
  echo.
  echo Paroles-serveur n a pas pu demarrer : Node.js est-il present ^(node.exe a cote de ce fichier^) ?
  pause
)
