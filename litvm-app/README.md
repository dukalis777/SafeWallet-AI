# SafeWallet AI - LitVM Edition

A separate LitVM LiteForge testnet web app inside the existing SafeWallet AI repository. The original Chrome extension remains unchanged.

## Current MVP

- Reads the official LitVM LiteForge RPC.
- Displays chain ID, latest block and RPC availability.
- Connects to an injected EVM wallet such as MetaMask or Rabby.
- Adds or switches the wallet to LitVM LiteForge.
- Inspects a public address for native zkLTC test balance and contract bytecode.
- Links inspected addresses to the official LiteForge explorer.
- Does not request seed phrases, private keys, signatures or transactions.

## Network configuration

- Network: LitVM LiteForge
- Chain ID: 4441 (hex 0x1159)
- Currency: zkLTC
- HTTP RPC: https://rpc.testnet.liteforge.zeeve.net/
- Explorer: https://explorer.testnet.liteforge.zeeve.net/

Verify current values against the official docs before deployment:
https://docs.litvm.com/get-started-on-testnet/network-configuration

## Run locally

From the repository root, start a static server in this folder. For example, with Node.js:

    cd litvm-app
    npx serve .

Open the local URL printed by the server. A wallet extension is needed for wallet connection; public RPC inspection works without connecting a wallet.

## Safety and limitations

This is an experimental testnet MVP, not an audit or a complete wallet security scanner. The bytecode check only distinguishes an address with code from one without code; it does not assess whether the code is malicious. No transaction is sent and no permission is changed.

## Next development steps

1. Add read-only token and NFT portfolio views.
2. Port the existing GoPlus address/token checks where provider coverage supports the target chain.
3. Build LitVM-native approval discovery using the current explorer API or a verified indexer; do not assume Etherscan supports LitVM.
4. Add contract verification/source metadata and explain unknown results clearly.
5. Deploy a useful on-chain component to LiteForge and submit the deployed app through the LitVM Testnet Hub.
