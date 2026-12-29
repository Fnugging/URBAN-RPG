# Runs the game on this computer: right-click, "Run with PowerShell", then open http://127.0.0.1:8790/
param([string]$Root = $PSScriptRoot, [int]$Port = 8790)
$types = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.json'='application/json'; '.png'='image/png'; '.jpg'='image/jpeg' }
$base = [IO.Path]::GetFullPath($Root).TrimEnd('\') + '\'
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("http://127.0.0.1:$Port/")
$l.Prefixes.Add("http://localhost:$Port/")
$l.Start()
Write-Host "Urban RPG: http://127.0.0.1:$Port/"
while ($l.IsListening) {
  $c = $l.GetContext()
  try {
    $p = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath.TrimStart('/'))
    if ($p -eq '') { $p = 'index.html' }
    $f = [IO.Path]::GetFullPath((Join-Path $base $p))
    $c.Response.Headers.Add('Cache-Control', 'no-store')
    if ($f.StartsWith($base) -and (Test-Path -LiteralPath $f -PathType Leaf)) {
      $b = [IO.File]::ReadAllBytes($f)
      $ext = [IO.Path]::GetExtension($f)
      if ($types.ContainsKey($ext)) { $c.Response.ContentType = $types[$ext] }
      $c.Response.OutputStream.Write($b, 0, $b.Length)
    } else { $c.Response.StatusCode = 404 }
    $c.Response.Close()
  } catch { }
}
