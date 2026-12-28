# Optional repair / download utility. Not needed when using the complete ZIP.
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$assets = Join-Path $root 'assets'
$runtime = Join-Path $assets 'runtime'
$voices = Join-Path $assets 'voices'
$licenses = Join-Path $assets 'licenses'
New-Item -ItemType Directory -Force $runtime,$voices,$licenses | Out-Null
$cdn = 'https://cdn.jsdelivr.net/npm/'
$hf = 'https://huggingface.co/rhasspy/piper-voices/resolve/6992629d6fdfcf57cbf19cae34e747a532a390f6/nl/'
$models = @{
 'nl_BE-rdh-medium'='nl_BE/rdh/medium/'
 'nl_BE-flemishguy-medium'='nl_BE/flemishguy/medium/'
 'nl_BE-nathalie-medium'='nl_BE/nathalie/medium/'
 'nl_NL-pim-medium'='nl_NL/pim/medium/'
 'nl_NL-ronnie-medium'='nl_NL/ronnie/medium/'
 'nl_NL-alex-medium'='nl_NL/alex/medium/'
 'nl_NL-mls-medium'='nl_NL/mls/medium/'
}
function Download-File($url,$path){
 Write-Host "Ophalen: $url"
 $tmp="$path.download"
 try { Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $tmp; Move-Item -Force $tmp $path }
 finally { if(Test-Path $tmp){Remove-Item $tmp -Force} }
}
foreach($file in @('ort.min.js','ort-wasm-simd.wasm','ort-wasm.wasm')){
 Download-File ($cdn+'onnxruntime-web@1.18.0/dist/'+$file) (Join-Path $runtime $file)
}
foreach($file in @('piper_phonemize.js','piper_phonemize.data','piper_phonemize.wasm')){
 Download-File ($cdn+'@diffusionstudio/piper-wasm@1.0.0/build/'+$file) (Join-Path $runtime $file)
}
foreach($id in $models.Keys){
 $url=$hf+$models[$id]+$id+'.onnx'
 $tmp=Join-Path ([System.IO.Path]::GetTempPath()) ([Guid]::NewGuid().ToString()+'.onnx')
 try {
  Download-File ($url+'.json') (Join-Path $voices ($id+'.onnx.json'))
  Download-File $url $tmp
  $stream=[System.IO.File]::OpenRead($tmp)
  try {
   $size=$stream.Length; $parts=@();$buf=New-Object byte[] (4000000);$i=0
   while($stream.Position -lt $size){
    $offset=0
    while($offset -lt $buf.Length){$n=$stream.Read($buf,$offset,$buf.Length-$offset);if($n -eq 0){break};$offset+=$n}
    $name=$id+'.onnx.part'+$i
    $dest=[System.IO.File]::Open((Join-Path $voices $name),[System.IO.FileMode]::Create)
    try{$dest.Write($buf,0,$offset)}finally{$dest.Dispose()}
    $parts+=$name;$i++
   }
  }finally{$stream.Dispose()}
  @{bytes=$size;parts=$parts}|ConvertTo-Json -Compress|Set-Content -Encoding ASCII (Join-Path $voices ($id+'.onnx.parts.json'))
 }finally{if(Test-Path $tmp){Remove-Item $tmp -Force}}
}
@{version=1;voices=@($models.Keys);speakerCount=58}|ConvertTo-Json -Compress|Set-Content -Encoding ASCII (Join-Path $assets 'installatie.json')
Write-Host 'Klaar. Upload de volledige map assets en de overige websitebestanden naar sprAAk.'
