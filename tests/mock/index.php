<?php
if (PHP_SAPI !== 'cli-server') exit;
$j=json_decode(file_get_contents('php://input'),true);
$m=end($j['messages']);
$r=['reply'=>'Nice! What else?', 'correction'=>str_contains($m['content'],'I has a dog')?'I have a dog.':'','memory_add'=>['Has a dog.'],'summary_et'=>'Väga hea.', 'cefr'=>'A2','phrases'=>[['en'=>'I have a dog.','et'=>'Mul on koer.']],'en'=>'serendipity','et'=>'õnnelik juhus'];
$r['items']=[['en'=>'torque wrench','et'=>'momentvõti']];
echo json_encode(['content'=>[['type'=>'text','text'=>json_encode($r)]]]);
