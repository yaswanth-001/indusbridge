const fs = require("node:fs")
const path = require("node:path")
const esbuild = require("esbuild")

process.chdir(__dirname)
esbuild.buildSync({
  absWorkingDir: __dirname,
  entryPoints: ["app.jsx"],
  bundle: true,
  loader: { ".jpg": "dataurl" },
  minifySyntax: true,
  minifyWhitespace: true,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  outfile: "dist/app.js",
  nodePaths: (process.env.NODE_PATH || "").split(path.delimiter).filter(Boolean)
})

const preview = path.join("dist","IndusBridge-Preview.html")
const source = fs.readFileSync("index.html", "utf8")
if (process.env.VERCEL && !process.env.RENDER_ORIGIN && process.env.DEMO_MODE !== 'offline')
  throw Error("Set RENDER_ORIGIN for Spring or DEMO_MODE=offline for a browser-only portfolio preview")
if (process.env.RENDER_ORIGIN) {
  const origin = new URL(process.env.RENDER_ORIGIN)
  if(origin.protocol !== 'https:' || origin.origin !== process.env.RENDER_ORIGIN.replace(/\/$/,''))
    throw Error("RENDER_ORIGIN must be an HTTPS origin without a path or credentials")
}
const page = process.env.RENDER_ORIGIN ? source : source.replace("<body ", "<body data-static ")
for (const dir of (process.env.RENDER_ORIGIN || process.env.VERCEL ? ["dist"] : ["dist", "../docs"])) {
  fs.mkdirSync(path.join(dir, "demo"), {recursive: true})
  if (dir !== "dist") {
    for (const file of ["app.js", "app.css"]) fs.copyFileSync(path.join("dist",file), path.join(dir,file))
  }
  fs.writeFileSync(path.join(dir,"index.html"), page.replaceAll('"/app.', '"./app.'))
  fs.writeFileSync(path.join(dir,"demo/index.html"), page.replaceAll('"/app.', '"../app.'))
}

if (!process.env.RENDER_ORIGIN && !process.env.VERCEL) {
  const js = fs.readFileSync('dist/app.js','utf8')
  const css = fs.readFileSync('dist/app.css','utf8')
  if (js.toLowerCase().includes('</script')) throw Error('Unsafe inline script boundary')
  const standalone = page.replace('<link rel="stylesheet" href="/app.css">',()=>'<style>'+css+'</style>')
    .replace('<script src="/app.js"></script>',()=>'<script>'+js+'</script>')
  fs.writeFileSync(preview,standalone)
} else if(fs.existsSync(preview)) fs.unlinkSync(preview)
