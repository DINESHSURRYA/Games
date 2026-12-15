param(
    [int]$Port = 8000,
    [int]$Minutes = 10,
    [switch]$NoBrowser,
    [switch]$Shuffle
)

$ErrorActionPreference = "Continue"
$baseDir = $PSScriptRoot

# Try requested port, falling back up to +20 if already in use
$listener = $null
$boundPort = $Port
for ($p = $Port; $p -le ($Port + 20); $p++) {
    try {
        $testListener = New-Object System.Net.HttpListener
        $testListener.Prefixes.Add("http://localhost:$p/")
        $testListener.Start()
        $listener = $testListener
        $boundPort = $p
        break
    } catch {
        if ($testListener) {
            try { $testListener.Close() } catch {}
        }
    }
}

if (-not $listener) {
    Write-Host "[ERROR] Could not bind any port from $Port to $($Port + 20)." -ForegroundColor Red
    exit 1
}

$queryParams = @("auto=1", "minutes=$Minutes", "layout=solo")
if ($Shuffle) { $queryParams += "shuffle=1" }
$hubUrl = "http://localhost:$boundPort/?" + ($queryParams -join "&")

function Write-Banner {
    Clear-Host
    Write-Host "================================================================" -ForegroundColor Cyan
    Write-Host "   DEVDAS PLAYS -- 24/7 OVERNIGHT AUTO-STREAM GAME SERVER" -ForegroundColor Yellow
    Write-Host "================================================================" -ForegroundColor Cyan
    Write-Host ("  Stream Hub URL : {0}" -f $hubUrl) -ForegroundColor Green
    Write-Host ("  Auto Rotation  : Every {0} minute(s) across all 11 games" -f $Minutes) -ForegroundColor White
    Write-Host "  Auto Director  : ON (Auto-cycles games, modes, themes & chaos)" -ForegroundColor White
    Write-Host "  Screen Mode    : FULL ENTIRE SCREEN (F11 + 100% Game Canvas)" -ForegroundColor White
    Write-Host ("  Root Folder    : {0}" -f $baseDir) -ForegroundColor DarkGray
    Write-Host "----------------------------------------------------------------" -ForegroundColor DarkCyan
    Write-Host "  Hotkeys in Browser:" -ForegroundColor Gray
    Write-Host "    [H] Hide/Show HUD   [N] Next Game   [P] Pause Rotation" -ForegroundColor DarkGray
    Write-Host "    [U] Toggle Controls [F11] Exit/Enter Fullscreen  [Ctrl+C] Stop" -ForegroundColor DarkGray
    Write-Host "================================================================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host ("[{0}] Server online at http://localhost:{1}/" -f (Get-Date -Format "HH:mm:ss"), $boundPort) -ForegroundColor Green
}

function Launch-StreamBrowser {
    param([string]$Url)

    $chromePaths = @(
        "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
        "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
        "$env:LocalAppData\Google\Chrome\Application\chrome.exe"
    )
    $edgePaths = @(
        "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
        "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
    )

    $streamProfileDir = Join-Path $env:LocalAppData "DevdasOvernightStreamBrowser"

    foreach ($exe in $chromePaths) {
        if (Test-Path $exe) {
            Write-Host ("[{0}] Launching Chrome in FULLSCREEN (audio unlocked)..." -f (Get-Date -Format "HH:mm:ss")) -ForegroundColor Cyan
            Start-Process -FilePath $exe -ArgumentList @(
                "--user-data-dir=`"$streamProfileDir`"",
                "--no-first-run",
                "--no-default-browser-check",
                "--start-fullscreen",
                "--autoplay-policy=no-user-gesture-required",
                "--disable-background-timer-throttling",
                "--disable-backgrounding-occluded-windows",
                "--disable-renderer-backgrounding",
                "--new-window",
                $Url
            )
            return
        }
    }

    foreach ($exe in $edgePaths) {
        if (Test-Path $exe) {
            Write-Host ("[{0}] Launching Edge in FULLSCREEN (audio unlocked)..." -f (Get-Date -Format "HH:mm:ss")) -ForegroundColor Cyan
            Start-Process -FilePath $exe -ArgumentList @(
                "--user-data-dir=`"$streamProfileDir`"",
                "--no-first-run",
                "--no-default-browser-check",
                "--start-fullscreen",
                "--autoplay-policy=no-user-gesture-required",
                "--disable-background-timer-throttling",
                "--disable-backgrounding-occluded-windows",
                "--disable-renderer-backgrounding",
                "--new-window",
                $Url
            )
            return
        }
    }

    Write-Host ("[{0}] Opening default browser..." -f (Get-Date -Format "HH:mm:ss")) -ForegroundColor Cyan
    Start-Process $Url
}

Write-Banner

if (-not $NoBrowser) {
    Launch-StreamBrowser -Url $hubUrl
}

$mimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".htm"  = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".mjs"  = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".png"  = "image/png"
    ".jpg"  = "image/jpeg"
    ".jpeg" = "image/jpeg"
    ".webp" = "image/webp"
    ".gif"  = "image/gif"
    ".svg"  = "image/svg+xml"
    ".ico"  = "image/x-icon"
    ".mp3"  = "audio/mpeg"
    ".wav"  = "audio/wav"
    ".ogg"  = "audio/ogg"
    ".woff" = "font/woff"
    ".woff2"= "font/woff2"
    ".ttf"  = "font/ttf"
}

$baseFull = [System.IO.Path]::GetFullPath($baseDir)
if (-not $baseFull.EndsWith([System.IO.Path]::DirectorySeparatorChar)) {
    $baseFull += [System.IO.Path]::DirectorySeparatorChar
}

try {
    while ($listener.IsListening) {
        try {
            $async = $listener.BeginGetContext($null, $null)
            while (-not $async.AsyncWaitHandle.WaitOne(250)) {
                # Keep loop responsive to Ctrl+C
            }
            $context = $listener.EndGetContext($async)
            $request = $context.Request
            $response = $context.Response

            $rawPath = [System.Uri]::UnescapeDataString($request.Url.LocalPath)

            # Live telemetry beacon endpoint from Stream Hub -> Terminal Log
            if ($rawPath -eq "/api/event") {
                $bodyText = ""
                if ($request.HasEntityBody) {
                    $reader = New-Object System.IO.StreamReader($request.InputStream, $request.ContentEncoding)
                    $bodyText = $reader.ReadToEnd()
                    $reader.Close()
                }
                try {
                    $evt = $bodyText | ConvertFrom-Json
                    $ts = Get-Date -Format "HH:mm:ss"
                    $type = if ($evt.type) { $evt.type.ToString().ToUpper() } else { "INFO" }
                    $msg = if ($evt.message) { $evt.message.ToString() } else { $bodyText }
                    $color = switch ($type) {
                        "SWITCH" { "Yellow" }
                        "AUTO"   { "Green" }
                        "MODE"   { "Cyan" }
                        "THEME"  { "Magenta" }
                        "WARN"   { "DarkYellow" }
                        "ERROR"  { "Red" }
                        default  { "Gray" }
                    }
                    Write-Host ("[{0}] [{1,-6}] {2}" -f $ts, $type, $msg) -ForegroundColor $color
                } catch {
                    # Ignore malformed telemetry payloads
                }
                $okBytes = [System.Text.Encoding]::UTF8.GetBytes('{"ok":true}')
                $response.StatusCode = 200
                $response.ContentType = "application/json; charset=utf-8"
                $response.Headers.Add("Cache-Control", "no-store")
                $response.ContentLength64 = $okBytes.Length
                $response.OutputStream.Write($okBytes, 0, $okBytes.Length)
                $response.Close()
                continue
            }

            if ($rawPath -eq "/api/health") {
                $payload = ('{"ok":true,"port":' + $boundPort + ',"minutes":' + $Minutes + '}')
                $okBytes = [System.Text.Encoding]::UTF8.GetBytes($payload)
                $response.StatusCode = 200
                $response.ContentType = "application/json; charset=utf-8"
                $response.Headers.Add("Cache-Control", "no-store")
                $response.ContentLength64 = $okBytes.Length
                $response.OutputStream.Write($okBytes, 0, $okBytes.Length)
                $response.Close()
                continue
            }

            $relPath = $rawPath.TrimStart('/')
            if ([string]::IsNullOrEmpty($relPath)) {
                $relPath = "stream-hub.html"
            } elseif ($relPath.EndsWith('/')) {
                $relPath = $relPath + "index.html"
            }

            $candidatePath = [System.IO.Path]::GetFullPath((Join-Path $baseDir ($relPath -replace '/', '\')))

            # Prevent directory traversal outside Games root
            if (-not $candidatePath.StartsWith($baseFull, [System.StringComparison]::OrdinalIgnoreCase)) {
                $response.StatusCode = 403
                $buf = [System.Text.Encoding]::UTF8.GetBytes("403 Forbidden")
                $response.OutputStream.Write($buf, 0, $buf.Length)
                $response.Close()
                continue
            }

            # If a game folder path without trailing slash is requested, serve its index.html
            if (Test-Path $candidatePath -PathType Container) {
                $candidatePath = Join-Path $candidatePath "index.html"
            }

            if (Test-Path $candidatePath -PathType Leaf) {
                $bytes = [System.IO.File]::ReadAllBytes($candidatePath)
                $ext = [System.IO.Path]::GetExtension($candidatePath).ToLower()
                $mime = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }

                $response.StatusCode = 200
                $response.ContentType = $mime
                $response.Headers.Add("Cache-Control", "no-store, no-cache, must-revalidate")
                $response.ContentLength64 = $bytes.Length
                $response.OutputStream.Write($bytes, 0, $bytes.Length)
            } else {
                $response.StatusCode = 404
                $buf = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $relPath")
                $response.ContentType = "text/plain; charset=utf-8"
                $response.ContentLength64 = $buf.Length
                $response.OutputStream.Write($buf, 0, $buf.Length)
            }
            $response.Close()
        } catch [System.Net.HttpListenerException] {
            if (-not $listener.IsListening) { break }
        } catch {
            # Never crash overnight on client disconnects or socket resets
            try { if ($response) { $response.Abort() } } catch {}
        }
    }
} finally {
    Write-Host ""
    Write-Host ("[{0}] Stopping overnight game server..." -f (Get-Date -Format "HH:mm:ss")) -ForegroundColor Yellow
    if ($listener) {
        try { $listener.Stop(); $listener.Close() } catch {}
    }
    Write-Host "Server stopped cleanly." -ForegroundColor Gray
}
