$ErrorActionPreference = 'Stop'
$owner = 'Houraikoishi'
$repoName = 'tarot-divination'
$projectDir = 'F:\tarot-divination'
$apiRoot = 'https://api.github.com'
$excludeNames = @('.publish_tarot_api.ps1', '.verify_pages.ps1', '.check_worker.mjs', '.check_spreads.mjs')

$credentialInput = "protocol=https`nhost=github.com`n`n"
$credentialOutput = $credentialInput | git credential fill
$password = ($credentialOutput | Where-Object { $_ -like 'password=*' } | Select-Object -First 1) -replace '^password=', ''
if ([string]::IsNullOrWhiteSpace($password)) { throw 'No GitHub credential found.' }
$headers = @{
  Authorization = "Bearer $password"
  Accept = 'application/vnd.github+json'
  'User-Agent' = 'tarot-divination-publisher'
  'X-GitHub-Api-Version' = '2022-11-28'
}
$repoUri = "$apiRoot/repos/$owner/$repoName"
$refUri = "$repoUri/git/refs/heads/main"
$ref = Invoke-RestMethod -Uri $refUri -Headers $headers -Method Get
$parentSha = $ref.object.sha
$files = @(Get-ChildItem -LiteralPath $projectDir -Recurse -File | Where-Object { $_.FullName -notlike "$projectDir\.git\*" -and $_.Name -notin $excludeNames })
$entries = New-Object System.Collections.Generic.List[object]
$counter = 0
foreach ($file in $files) {
  $counter++
  $relative = $file.FullName.Substring($projectDir.Length + 1).Replace('\', '/')
  $bytes = [System.IO.File]::ReadAllBytes($file.FullName)
  $blobBody = @{ content = [Convert]::ToBase64String($bytes); encoding = 'base64' } | ConvertTo-Json -Compress
  $blob = Invoke-RestMethod -Uri "$repoUri/git/blobs" -Headers $headers -Method Post -Body $blobBody -ContentType 'application/json'
  $entries.Add(@{ path = $relative; mode = '100644'; type = 'blob'; sha = $blob.sha })
}
$treeBody = @{ base_tree = $parentSha; tree = $entries.ToArray() } | ConvertTo-Json -Depth 5 -Compress
$tree = Invoke-RestMethod -Uri "$repoUri/git/trees" -Headers $headers -Method Post -Body $treeBody -ContentType 'application/json'
$commitBody = @{ message = 'Add AI tarot reading and nine spreads'; tree = $tree.sha; parents = @($parentSha) } | ConvertTo-Json -Depth 4 -Compress
$commit = Invoke-RestMethod -Uri "$repoUri/git/commits" -Headers $headers -Method Post -Body $commitBody -ContentType 'application/json'
$updateBody = @{ sha = $commit.sha; force = $false } | ConvertTo-Json -Compress
Invoke-RestMethod -Uri $refUri -Headers $headers -Method Patch -Body $updateBody -ContentType 'application/json' | Out-Null
Write-Output "files=$($files.Count)"
Write-Output "commit=$($commit.sha)"
Write-Output "pages=https://$($owner.ToLower()).github.io/$repoName/"
