import {createServer} from 'node:http';
import {createSocket} from 'node:dgram';
import {once} from 'node:events';
import {createHash,randomBytes} from 'node:crypto';

export async function recorderFixture(rtsp:string){
  const ip='127.0.0.1',password=randomBytes(18).toString('hex');
  let endpoint='';
  const http=createServer(async(req,res)=>{
    let source='';
    for await(const b of req)source+=b;
    const nonce=source.match(/<wsse:Nonce [^>]*>([^<]+)/)?.[1]??'';
    const at=source.match(/<wsu:Created>([^<]+)/)?.[1]??'';
    const digest=createHash('sha1').update(Buffer.from(nonce,'base64')).update(at).update(password).digest('base64');
    if(!nonce||!at||!source.includes(digest)||source.includes(password)||!source.includes('test-viewer')){
      res.writeHead(401);res.end();return;
    }
    const body=source.includes('GetCapabilities')?'<Capabilities><Media><XAddr>'+endpoint+'/media</XAddr></Media></Capabilities>':
      source.includes('GetProfiles')?'<Profiles token="left"><Name>Garage</Name></Profiles><Profiles token="right"><Name>Front door</Name></Profiles>':
      source.includes('GetStreamUri')&&source.includes('>right<')?'<MediaUri><Uri>'+rtsp+'</Uri></MediaUri>':'<Fault/>';
    res.end('<s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope"><s:Body>'+body+'</s:Body></s:Envelope>');
  });
  http.listen(0,ip);await once(http,'listening');
  const address=http.address();if(!address||typeof address==='string')throw Error('No test recorder');
  endpoint='http://'+ip+':'+address.port;
  const udp=createSocket('udp4');
  udp.on('message',(data,from)=>{
    const id=data.toString().match(/<a:MessageID>([^<]+)/)?.[1];
    if(!id||from.address!==ip)return;
    udp.send('<Envelope><RelatesTo>'+id+'</RelatesTo><ProbeMatch><Scopes>onvif://www.onvif.org/name/Test_recorder</Scopes><XAddrs>'+endpoint+'/device</XAddrs></ProbeMatch></Envelope>',from.port,ip);
  });
  udp.bind(0,ip);await once(udp,'listening');
  return {port:udp.address().port,password,close(){udp.close();http.close();http.closeAllConnections();}};
}
