const LITVM = {chainId:"0x1159",chainIdDecimal:4441,chainName:"LitVM LiteForge",nativeCurrency:{name:"zkLTC",symbol:"zkLTC",decimals:18},rpcUrls:["https://rpc.testnet.liteforge.zeeve.net/"],blockExplorerUrls:["https://explorer.testnet.liteforge.zeeve.net/"]};
const RPC=LITVM.rpcUrls[0], $=id=>document.getElementById(id);
let inspectedContract=null;
async function rpc(method,params=[]){const response=await fetch(RPC,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params})});if(!response.ok)throw new Error("RPC HTTP "+response.status);const payload=await response.json();if(payload.error)throw new Error(payload.error.message||"RPC request failed");return payload.result}
function shortAddress(address){return address.slice(0,8)+"…"+address.slice(-6)}
function validAddress(value){return /^0x[a-fA-F0-9]{40}$/.test(value)}
function formatNative(hexWei){const wei=BigInt(hexWei),whole=wei/10n**18n,fraction=(wei%10n**18n).toString().padStart(18,"0").replace(/0+$/,"");return whole.toLocaleString("en-US")+(fraction?"."+fraction:"")+" zkLTC"}
async function refreshNetwork(){$("rpc-status").textContent="Checking…";try{const [chainHex,blockHex]=await Promise.all([rpc("eth_chainId"),rpc("eth_blockNumber")]);const chain=Number.parseInt(chainHex,16);$("chain-id").textContent=String(chain);$("network-name").textContent=chain===LITVM.chainIdDecimal?"Connected":"Unexpected chain";$("network-name").className=chain===LITVM.chainIdDecimal?"ok":"warn";$("block-number").textContent=Number.parseInt(blockHex,16).toLocaleString("en-US");$("rpc-status").textContent="Online";$("rpc-status").className="ok"}catch(error){$("network-name").textContent="Unavailable";$("chain-id").textContent="—";$("block-number").textContent="—";$("rpc-status").textContent="Offline";$("rpc-status").className="error";$("wallet-status").textContent="RPC check failed: "+error.message}}
async function connectWallet(){if(!window.ethereum){$("wallet-status").textContent="No EVM wallet detected. Install MetaMask, Rabby or another compatible wallet.";return}try{const accounts=await window.ethereum.request({method:"eth_requestAccounts"});if(!accounts.length)throw new Error("No account returned by wallet.");const chain=await window.ethereum.request({method:"eth_chainId"});$("wallet-status").textContent="Connected: "+shortAddress(accounts[0])+(chain===LITVM.chainId?" · LitVM":" · Switch to LitVM to use this network.")}catch(error){$("wallet-status").textContent="Wallet connection cancelled or failed: "+error.message}}
async function switchNetwork(){if(!window.ethereum){$("wallet-status").textContent="Install an EVM-compatible wallet first.";return}try{await window.ethereum.request({method:"wallet_switchEthereumChain",params:[{chainId:LITVM.chainId}]})}catch(error){if(error.code!==4902){$("wallet-status").textContent="Network switch failed: "+error.message;return}try{await window.ethereum.request({method:"wallet_addEthereumChain",params:[LITVM]})}catch(addError){$("wallet-status").textContent="Could not add LitVM: "+addError.message;return}}$("wallet-status").textContent="LitVM LiteForge selected in your wallet.";await refreshNetwork()}
async function inspectAddress(event){event.preventDefault();const address=$("address").value.trim(),panel=$("inspection"),button=$("inspect");if(!validAddress(address)){inspectedContract=null;$("scan-contract").disabled=true;$("scanner-status").textContent="Inspect a contract address above to enable scanning.";panel.className="inspection";panel.textContent="Invalid address format. Enter a 42-character EVM address beginning with 0x.";return}button.disabled=true;button.textContent="Reading blockchain…";panel.className="inspection";panel.textContent="Fetching public on-chain data from LitVM LiteForge…";try{const [balance,code]=await Promise.all([rpc("eth_getBalance",[address,"latest"]),rpc("eth_getCode",[address,"latest"])]);const isContract=code!=="0x"&&code!=="0x0",type=isContract?"Contract bytecode found":"No contract bytecode (EOA or empty address)";inspectedContract=isContract?{address,code}:null;$("scan-contract").disabled=!isContract;$("scanner-status").textContent=isContract?"Contract detected. Run the read-only signal scan.":"No contract bytecode detected. Scanner is disabled."; $("contract-results").className="inspection empty";$("contract-results").textContent="Contract scan results will appear here.";panel.replaceChildren();const heading=document.createElement("strong");heading.textContent="Address inspected";heading.className="ok";panel.appendChild(heading);const grid=document.createElement("div");grid.className="result-grid";for(const [label,value] of [["ADDRESS",shortAddress(address)],["NATIVE BALANCE",formatNative(balance)],["ACCOUNT TYPE",type]]){const cell=document.createElement("div");cell.className="result-cell";const caption=document.createElement("span");caption.textContent=label;const strong=document.createElement("strong");strong.textContent=value;cell.append(caption,strong);grid.appendChild(cell)}panel.appendChild(grid);const link=document.createElement("a");link.href=LITVM.blockExplorerUrls[0]+"address/"+address;link.target="_blank";link.rel="noreferrer";link.textContent="View address in LiteForge Explorer ↗";link.style.cssText="display:inline-block;margin-top:14px;color:#b9a7ff";panel.appendChild(link);const note=document.createElement("p");note.textContent="Read-only result. A contract bytecode check does not audit or prove a contract is safe.";panel.appendChild(note)}catch(error){panel.textContent="Could not inspect address: "+error.message}finally{button.disabled=false;button.textContent="Inspect address →"}}
$("scan-contract").addEventListener("click",scanContract);$("connect").addEventListener("click",connectWallet);$("switch").addEventListener("click",switchNetwork);$("inspect-form").addEventListener("submit",inspectAddress);if(window.ethereum){window.ethereum.on?.("accountsChanged",accounts=>{$("wallet-status").textContent=accounts.length?"Connected: "+shortAddress(accounts[0]):"Wallet disconnected."});window.ethereum.on?.("chainChanged",refreshNetwork)}refreshNetwork();setInterval(refreshNetwork,30000);
const EIP1967_SLOTS = {
  implementation:"0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc",
  admin:"0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103",
  beacon:"0xa3f0ad74e5423aebfd80d3ef4346578335a9a72aeaee59ff6cb3582b35133d50"
};
function addSignal(list,title,detail,kind="good"){const item=document.createElement("article");item.className="signal-item "+kind;const heading=document.createElement("strong");heading.textContent=title;const body=document.createElement("p");body.textContent=detail;item.append(heading,body);list.appendChild(item)}
async function scanContract(){
  const button=$("scan-contract"),panel=$("contract-results"),status=$("scanner-status");
  if(!inspectedContract)return;
  button.disabled=true;button.textContent="Scanning…";status.textContent="Reading EIP-1967 slots and beacon details from LitVM…";panel.className="inspection";panel.textContent="Checking deployed bytecode, proxy storage slots and any detected beacon…";
  try{
    const codeBytes=(inspectedContract.code.length-2)/2;
    const entries=await Promise.all(Object.entries(EIP1967_SLOTS).map(async([name,slot])=>{
      try{
        const value=await rpc("eth_getStorageAt",[inspectedContract.address,slot,"latest"]);
        return {name,slot,value};
      }catch(error){return {name,slot,error}}
    }));
    const populated=entries.filter(x=>x.value&&BigInt(x.value)!==0n);
    panel.replaceChildren();
    const heading=document.createElement("strong");heading.textContent="Contract signal scan complete";heading.className="ok";panel.appendChild(heading);
    const summary=document.createElement("div");summary.className="scan-summary";
    for(const [label,value] of [["BYTECODE",codeBytes.toLocaleString("en-US")+" bytes"],["PROXY SLOTS",populated.length+" populated"],["RPC","Read only"]]){
      const chip=document.createElement("span");chip.className="scan-chip";chip.textContent=label+": "+value;summary.appendChild(chip)
    }
    panel.appendChild(summary);
    const list=document.createElement("div");list.className="signal-list";
    addSignal(list,"Deployed bytecode detected",codeBytes.toLocaleString("en-US")+" bytes of runtime bytecode were returned by eth_getCode.","good");
    for(const entry of entries){
      if(entry.error){addSignal(list,"EIP-1967 "+entry.name+" slot unavailable",entry.error.message||"The RPC did not return this storage slot.","flag");continue}
      const raw=entry.value.toLowerCase(),addressPart="0x"+raw.slice(-40),isSet=BigInt(raw)!==0n;
      if(!isSet){addSignal(list,"EIP-1967 "+entry.name+" slot is zero","No value was found in this standard proxy storage slot. This does not rule out other proxy patterns.","good");continue}
      const detail=entry.name==="implementation"?"A non-zero implementation slot was found. This is a proxy-related signal; verify the implementation address and upgrade controls.":entry.name==="admin"?"A non-zero admin slot was found. This indicates an admin address is configured; it does not establish whether control is safe.":"A non-zero beacon slot was found. The scanner will now inspect the beacon contract.";
      addSignal(list,"EIP-1967 "+entry.name+" slot populated",detail+" Stored address: "+addressPart,"flag");
      if(entry.name==="beacon"){
        try{
          const beaconCode=await rpc("eth_getCode",[addressPart,"latest"]);
          if(!beaconCode||beaconCode==="0x"||beaconCode==="0x0"){
            addSignal(list,"Beacon address has no deployed bytecode","No runtime bytecode was returned for the address stored in the EIP-1967 beacon slot: "+addressPart,"flag");
          }else{
            addSignal(list,"Beacon contract bytecode detected",(beaconCode.length-2)/2+" bytes at "+addressPart,"good");
            try{
              const result=await rpc("eth_call",[{to:addressPart,data:"0x5c60da1b"},"latest"]);
              if(typeof result==="string"&&/^0x[0-9a-fA-F]{64}$/.test(result)){
                const implementationAddress="0x"+result.slice(-40);
                if(/^0x0{40}$/i.test(implementationAddress)){
                  addSignal(list,"Beacon implementation is zero","The beacon implementation() call returned the zero address. This is not a usable implementation address.","flag");
                }else{
                  addSignal(list,"Beacon implementation returned", "implementation() returned "+implementationAddress+".","flag");
                  try{
                    const implementationCode=await rpc("eth_getCode",[implementationAddress,"latest"]);
                    if(implementationCode&&implementationCode!=="0x"&&implementationCode!=="0x0"){
                      addSignal(list,"Implementation bytecode detected",(implementationCode.length-2)/2+" bytes at "+implementationAddress,"good");
                    }else{
                      addSignal(list,"Implementation has no bytecode","No runtime bytecode was returned for "+implementationAddress+".","flag");
                    }
                  }catch(codeError){addSignal(list,"Implementation bytecode check unavailable",codeError.message||"Could not read implementation bytecode.","flag")}
                }
              }else{
                addSignal(list,"Beacon implementation response unexpected","The eth_call response was not a single ABI-encoded address. Returned: "+String(result).slice(0,120),"flag");
              }
            }catch(callError){
              addSignal(list,"Beacon implementation() call failed",callError.message||"The beacon did not return an implementation address using implementation().","flag");
            }
          }
        }catch(beaconError){
          addSignal(list,"Beacon bytecode check unavailable",beaconError.message||"Could not inspect the beacon address.","flag");
        }
      }
    }
    if(!populated.length&&entries.every(x=>!x.error))addSignal(list,"No standard EIP-1967 proxy slots detected","The three checked EIP-1967 slots are zero. Other proxy designs or custom storage layouts may still exist.","good");
    addSignal(list,"Limits of this scan","This scanner checks three standard EIP-1967 slots and, when a beacon slot is populated, attempts a read-only implementation() call and bytecode checks. It does not decompile bytecode, inspect source code, test permissions, detect all proxy patterns, or prove that a contract is safe. Treat each finding as a signal for manual review.","flag");
    panel.appendChild(list);status.textContent="Scan finished. "+populated.length+" populated standard proxy slot(s) found.";
  }catch(error){panel.textContent="Contract scan failed: "+error.message;status.textContent="Scan failed."}
  finally{button.disabled=!inspectedContract;button.textContent="Scan inspected contract →"}
}