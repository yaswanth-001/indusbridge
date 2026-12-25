@echo off
setlocal
title IndusBridge - Keep this window open
pushd "%~dp0" || goto failed
set "APP_JAR=IndusBridge.jar"
if not exist "%APP_JAR%" set "APP_JAR=backend\target\makematch-0.1.0.jar"
if exist "%APP_JAR%" goto launch
if not exist "backend\pom.xml" goto missing
where mvn.cmd >nul 2>nul || goto missing
if not exist "frontend\dist" mkdir "frontend\dist"
if not exist "frontend\dist\app.js" copy /y "docs\app.js" "frontend\dist\app.js" >nul
if not exist "frontend\dist\app.css" copy /y "docs\app.css" "frontend\dist\app.css" >nul
echo Building the Spring Boot server for the first run...
call mvn.cmd -B -f backend\pom.xml package
if errorlevel 1 goto failed
:launch
set "APP_JAVA=java.exe"
if defined JAVA_HOME if exist "%JAVA_HOME%\bin\java.exe" set "APP_JAVA=%JAVA_HOME%\bin\java.exe"
if exist "%ProgramFiles%\Java\jdk-21\bin\java.exe" set "APP_JAVA=%ProgramFiles%\Java\jdk-21\bin\java.exe"
if exist "%ProgramFiles%\Java\jdk-17\bin\java.exe" set "APP_JAVA=%ProgramFiles%\Java\jdk-17\bin\java.exe"
set "INDUSBRIDGE_OPEN_CHROME=true"
if /i "%~1"=="--no-browser" set "INDUSBRIDGE_OPEN_CHROME=false"
echo Starting IndusBridge. Keep this window open.
echo The app will check the server before opening Chrome Incognito.
"%APP_JAVA%" -jar "%APP_JAR%" --server.address=127.0.0.1 --spring.profiles.active=desktop --spring.datasource.url=jdbc:h2:mem:preview --spring.datasource.username=sa --spring.datasource.password= --spring.main.banner-mode=off --logging.level.root=WARN
if errorlevel 1 goto failed
popd
exit /b 0
:missing
echo For the source edition install JDK 17 and Maven 3.9, or use the Windows release.
echo The Windows release needs IndusBridge.jar beside this launcher.
:failed
echo Check that Java 17 or 21 is installed. For a browser-only demo open IndusBridge-Preview.html.
pause
exit /b 1
