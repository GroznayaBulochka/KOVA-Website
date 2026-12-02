<#!
.SYNOPSIS
  Read only: list visible/enabled UiAutomator click targets and their labels from
  existing native capture XML. It does NOT generate or infer routes.
.EXAMPLE
  .\qa\inspect-capture-ui.ps1 -Path .\qa\artifacts\current-capture\raw
.EXAMPLE
  .\qa\inspect-capture-ui.ps1 -Path .\qa\artifacts\current-capture\raw\home.xml -IncludeNonClickable
#>
param(
  [Parameter(Mandatory=$true)][string[]] $Path,
  [switch] $IncludeNonClickable,
  [ValidateRange(1,100)][int] $MaxLabels=12
)
$ErrorActionPreference='Stop'
function Get-Bounds([System.Xml.XmlElement]$node){
  if($node.GetAttribute('bounds') -match '^\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]$'){
    return ,@([int]$Matches[1],[int]$Matches[2],[int]$Matches[3],[int]$Matches[4])
  }
  return $null
}
function Test-Visible([System.Xml.XmlElement]$node){
  # Genuine accessibility rectangles must have positive area. A missing
  # visible-to-user attribute is surfaced as unknown, not positive evidence.
  $bounds=Get-Bounds $node
  return ($null -ne $bounds -and $bounds[2] -gt $bounds[0] -and $bounds[3] -gt $bounds[1] -and $node.GetAttribute('visible-to-user') -ne 'false')
}
function Get-Labels([System.Xml.XmlElement]$node){
  return ,@(@($node.GetAttribute('text'),$node.GetAttribute('content-desc')) | Where-Object { $_ -ne '' } | Select-Object -Unique)
}
function Get-NodePath([System.Xml.XmlElement]$node){
  $parts=@()
  for($candidate=$node;$candidate -is [System.Xml.XmlElement] -and $candidate.Name -eq 'node';$candidate=$candidate.ParentNode){
    $parts=,$candidate.GetAttribute('index')+$parts
  }
  return ($parts -join '/')
}
function Get-NodeSummary([System.Xml.XmlElement]$node){
  return [ordered]@{
    path=Get-NodePath $node
    labels=Get-Labels $node
    bounds=Get-Bounds $node
    class=$node.GetAttribute('class')
    resourceId=$node.GetAttribute('resource-id')
    package=$node.GetAttribute('package')
    clickable=$node.GetAttribute('clickable') -eq 'true'
    enabled=$node.GetAttribute('enabled') -eq 'true'
    scrollable=$node.GetAttribute('scrollable') -eq 'true'
    visibleToUser=$node.GetAttribute('visible-to-user')
  }
}
$files=@(foreach($inputPath in $Path){
  $item=Get-Item -LiteralPath $inputPath
  if($item.PSIsContainer){ Get-ChildItem -LiteralPath $item.FullName -Recurse -File -Filter '*.xml' }
  elseif($item.Extension -eq '.xml'){$item}
  else{throw "Expected existing UI XML file or directory: $($item.FullName)"}
}) | Sort-Object FullName -Unique
if($files.Count -eq 0){throw 'No XML files found'}
foreach($file in $files){
  $settings=[System.Xml.XmlReaderSettings]::new()
  $settings.DtdProcessing=[System.Xml.DtdProcessing]::Prohibit
  $settings.XmlResolver=$null
  $reader=[System.Xml.XmlReader]::Create($file.FullName,$settings)
  $xml=[System.Xml.XmlDocument]::new(); $xml.XmlResolver=$null
  try{$xml.Load($reader)}finally{$reader.Dispose()}
  if($xml.DocumentElement.Name -ne 'hierarchy'){continue}
  $results=@(foreach($node in $xml.SelectNodes('//node')){
    if(-not (Test-Visible $node)){continue}
    if(-not $IncludeNonClickable -and ($node.GetAttribute('clickable') -ne 'true' -or $node.GetAttribute('enabled') -ne 'true')){continue}
    $summary=Get-NodeSummary $node
    # Compose places semantics on a parent while the visible text/content
    # description often belongs to an otherwise nonclickable descendant.
    $summary.descendantLabels=@(foreach($descendant in $node.SelectNodes('.//node[@text!="" or @content-desc!=""]')){
      if(Test-Visible $descendant){[ordered]@{labels=Get-Labels $descendant; bounds=Get-Bounds $descendant;path=Get-NodePath $descendant}}
    }) | Select-Object -First $MaxLabels
    $summary.ancestors=@(for($ancestor=$node.ParentNode;$ancestor -is [System.Xml.XmlElement] -and $ancestor.Name -eq 'node';$ancestor=$ancestor.ParentNode){
      if($ancestor -eq $node.ParentNode -or $ancestor.GetAttribute('clickable') -eq 'true' -or $ancestor.GetAttribute('scrollable') -eq 'true' -or (Get-Labels $ancestor).Count -gt 0){Get-NodeSummary $ancestor}
    })
    $summary
  })
  [ordered]@{file=$file.FullName;rootBounds=Get-Bounds ($xml.SelectSingleNode('/hierarchy/node'));nodes=$results} | ConvertTo-Json -Depth 10 -Compress
}
