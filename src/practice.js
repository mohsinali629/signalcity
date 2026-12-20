// The last number names the teaching stop that supplies evidence (one-based).
const checks = [
  ['Identify the next hop for a remote destination.', 'Does a warm DNS result replace the search response?', false,'A cached address skips lookup. The browser must still request results.',11],
  ['Distinguish local delivery from routed delivery.', 'Can the printer still work with the wrong gateway?',true,'Both devices use the same prefix. The laptop resolves the printer directly.',5],
  ['Read the next hop before and after convergence.', 'Must the path with fewer hops have lower cost?',false,'The installed route uses the sum of configured link costs. These two paths have equal hop counts.',4],
  ['Locate the first stream that can be delivered.', 'Does QUIC give every stream separate congestion control?',false,'Streams can deliver independently but share the connection’s congestion budget.',6],
  ['Find the reservation and release of a voice slot.', 'Does a silent pause free the slot?',false,'The exchange keeps the recurring slot until release. At 8,000 samples/s and 8 bits each, one direction uses 64 kbit/s before framing.',6],
  ['Identify a missed playout deadline.', 'Can a larger playout buffer hide late arrivals?',true,'More waiting absorbs some variation at the cost of conversation delay. Each 20 ms packet carries 160 bytes of speech and 40 bytes of headers. At 50 packets/s that is 80 kbit/s.',6],
  ['Separate control translation from media conversion.', 'Can a gateway call ring but have no audio?',true,'SIP and ISUP can complete while the RTP to circuit mapping is interrupted.',6],
  ['Name the functions that carry LTE speech.', 'Does speech pass through the MME?',false,'The MME coordinates mobility. User traffic follows the serving and packet gateways.',6],
  ['Determine which radio carries a fallback call.', 'Does the UPF carry user traffic in standalone 5G?',true,'The UPF forwards user traffic. The AMF and SMF manage access and sessions.',6],
  ['Find the first sustained neighbour advantage.', 'Does any brief crossing of the margin force a switch?',false,'The advantage must last for the configured trigger interval. A longer interval can postpone a necessary switch.',3],
  ['Recognise AM envelope and FM cycle changes.', 'Does turning off a receiver stop the transmitter?',false,'The selected receiver stops playing. The same broadcast can still reach the other two receivers.',0],
  ['Restore the blocked path and explain why.', 'Does 2.4 GHz propagate faster in free space than 100 MHz?',false,'Both travel at about 300 million metres per second. Dividing by frequency gives wavelengths of 12.5 cm and 3 m respectively.',0],
  ['Measure trunk copies before and after the split.', 'Do three unicast viewers need 18 Mbit/s here?',true,'Each copy uses 6 Mbit/s. Multicast carries one copy across the common trunk before replication.',3],
  ['Identify the largest delay term.', 'Can summarising at the sensor reduce upstream load?',true,'The model sends ten reports each second. Reducing 12,000 bytes to 120 divides the payload rate by 100.',1],
  ['Reconcile offered, delivered, dropped and queued bits.', 'Does a second slice double physical capacity?',false,'Both slices share one 16 Mbit/s trunk. The admission policy limits what enters the queue.',6],
  ['Distinguish installing rules from placing functions.', 'Must established sessions migrate to the second instance?',false,'New sessions can use host B while existing sessions drain on host A.',5],
  ['Defend a repair with a trace event and a measured result.', 'Can multicast alone remove the route interruption?',false,'Reducing load leaves spare capacity after convergence. During the 80 ms interruption there is no forwarding path.',4]
]
const mastered = new Set()
export function practice(id,replay) {
  const panel = document.getElementById('practice')
  const [objective,q,answer,reason,step] = checks[Number(id.slice(1))-1]
  panel.innerHTML = '<div><small>SKILL CHECK · '+id+'</small><h3>'+objective+'</h3><p>'+q+'</p><button class="outline">Yes</button> <button class="outline">No</button><p role="status"></p></div><aside></aside>'
  const progress = () => panel.querySelector('aside').textContent = mastered.size+' / 17 skills checked this session'
  progress()
  panel.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>{
    const correct=(i===0)===answer
    if(correct) mastered.add(id)
    progress()
    const output=panel.querySelector('p[role]')
    output.textContent=(correct?'Correct. ':'Review the evidence. ')+reason
    if(step){
      const jump=document.createElement('button')
      jump.className='text-btn'
      jump.textContent='Replay baseline · step '+step
      jump.onclick=()=>replay(step-1)
      output.append(jump)
    }
  })
}

export function delayLab() {
  const box=document.getElementById('delay-lab')
  box.innerHTML='<summary>How this is calculated · fibre delay</summary><p>Try one store-and-forward hop. These teaching inputs omit overhead, retries and pipelining. Changing them leaves the lesson trace intact.</p>'+
    ['Bytes','Rate in Mbit/s','Length in km','Queue in µs','Processing in µs'].map((title,i)=>
      '<label>'+title+'<input type="number" min="'+[1,.001,.001,0,0][i]+'" max="1000000" step="'+(i?'any':'1')+'" required value="'+[1500,100,1,0,0][i]+'"></label>').join('')+
    '<output></output><p>Serialisation = bytes × 8 ÷ Mbit/s. Propagation = kilometres ÷ 0.2 km/µs, assuming light in fibre travels at 200,000 km/s. Add each wait and processing time once.</p>'
  box.oninput=()=>{
    const [bytes,rate,length,queue,processing]=[...box.querySelectorAll('input')].map(el=>el.valueAsNumber)
    const tx=bytes*8/rate, prop=length/.2
    box.querySelector('output').textContent=box.querySelector(':invalid')?'Check the inputs. Rate, length and bytes must be positive.':
      tx.toFixed(2)+' µs serialisation + '+prop.toFixed(2)+' µs propagation + '+queue+' µs queue + '+processing+' µs processing = '+(tx+prop+queue+processing).toFixed(2)+' µs'
  }
  box.oninput()
}
