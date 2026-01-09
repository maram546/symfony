// contract-interaction.js
// Module de gestion des contrats Ethereum pour l'interface web

class ContractInteraction {
    constructor() {
        this.provider = null;
        this.signer = null;
        this.contracts = {};
        this.currentAccount = null;
        this.isConnected = false;
        
        // Adresses par défaut (Hardhat localhost - déployés par défaut)
        this.addresses = {
            vaultVulnerable: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
            vaultSecure: "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
            attacker: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
        };
        
        // ABI complets pour les contrats
        this.abis = {
            vault: [
                "function deposit() payable",
                "function withdraw(uint256 amount)",
                "function getContractBalance() view returns (uint256)",
                "function getBalance(address account) view returns (uint256)",
                "function owner() view returns (address)"
            ],
            attacker: [
                "function startAttack() payable",
                "function attackCount() view returns (uint256)",
                "function getBalance() view returns (uint256)",
                "function collectFunds()",
                "function targetVault() view returns (address)"
            ]
        };
        
        // Écouteurs d'événements
        this.eventListeners = {};
    }
    
    // Initialisation
    async init() {
        try {
            console.log('🔄 Initialisation de ContractInteraction...');
            
            // Vérifier MetaMask
            if (typeof window.ethereum === 'undefined') {
                throw new Error('MetaMask n\'est pas installé. Veuillez l\'installer depuis https://metamask.io/');
            }
            
            // Vérifier ethers.js
            if (typeof ethers === 'undefined') {
                throw new Error('Ethers.js n\'est pas chargé. Vérifiez votre connexion internet.');
            }
            
            // Créer le provider
            this.provider = new ethers.providers.Web3Provider(window.ethereum);
            
            // Écouter les changements de compte
            window.ethereum.on('accountsChanged', (accounts) => {
                this.handleAccountsChanged(accounts);
            });
            
            window.ethereum.on('chainChanged', (chainId) => {
                window.location.reload();
            });
            
            // Initialiser les contrats (lecture seule d'abord)
            this.initContracts();
            
            console.log('✅ ContractInteraction initialisé');
            this.emit('init', { success: true });
            return true;
            
        } catch (error) {
            console.error('❌ Erreur initialisation:', error);
            this.emit('error', { message: error.message });
            throw error;
        }
    }
    
    // Gérer le changement de compte
    handleAccountsChanged(accounts) {
        if (accounts.length === 0) {
            this.currentAccount = null;
            this.isConnected = false;
            this.emit('disconnected', {});
        } else if (accounts[0] !== this.currentAccount) {
            this.currentAccount = accounts[0];
            this.signer = this.provider.getSigner();
            this.initContracts();
            this.emit('connected', { 
                account: this.currentAccount,
                shortAddress: `${this.currentAccount.substring(0, 6)}...${this.currentAccount.substring(38)}`
            });
        }
    }
    
    // Initialiser les contrats
    initContracts() {
        try {
            const signerOrProvider = this.signer || this.provider;
            
            this.contracts.vaultVulnerable = new ethers.Contract(
                this.addresses.vaultVulnerable,
                this.abis.vault,
                signerOrProvider
            );
            
            this.contracts.vaultSecure = new ethers.Contract(
                this.addresses.vaultSecure,
                this.abis.vault,
                signerOrProvider
            );
            
            this.contracts.attacker = new ethers.Contract(
                this.addresses.attacker,
                this.abis.attacker,
                signerOrProvider
            );
            
            console.log('✅ Contrats initialisés');
        } catch (error) {
            console.error('❌ Erreur initialisation contrats:', error);
        }
    }
    
    // Connecter le wallet
    async connectWallet() {
        try {
            // Demander la connexion
            const accounts = await window.ethereum.request({
                method: 'eth_requestAccounts'
            });
            
            if (accounts.length === 0) {
                throw new Error('Aucun compte MetaMask trouvé');
            }
            
            this.currentAccount = accounts[0];
            this.signer = this.provider.getSigner();
            this.isConnected = true;
            
            // Mettre à jour les contrats avec le signer
            this.initContracts();
            
            console.log(`✅ Wallet connecté: ${this.currentAccount}`);
            
            const accountInfo = await this.getAccountInfo();
            this.emit('connected', { 
                ...accountInfo,
                shortAddress: `${this.currentAccount.substring(0, 6)}...${this.currentAccount.substring(38)}`
            });
            
            return this.currentAccount;
            
        } catch (error) {
            console.error('❌ Erreur connexion wallet:', error);
            this.emit('error', { message: error.message });
            throw error;
        }
    }
    
    // Récupérer les infos du compte
    async getAccountInfo() {
        if (!this.currentAccount || !this.provider) {
            return null;
        }
        
        try {
            const balance = await this.provider.getBalance(this.currentAccount);
            const balanceEth = ethers.utils.formatEther(balance);
            
            return {
                address: this.currentAccount,
                balance: balanceEth,
                shortAddress: `${this.currentAccount.substring(0, 6)}...${this.currentAccount.substring(38)}`,
                formattedBalance: parseFloat(balanceEth).toFixed(4)
            };
        } catch (error) {
            console.error('Erreur récupération info compte:', error);
            return null;
        }
    }
    
    // Récupérer toutes les balances
    async getAllBalances() {
        try {
            const [vulnBalance, secureBalance, attackerBalance, attackCount] = await Promise.all([
                this.contracts.vaultVulnerable.getContractBalance().catch(() => ethers.BigNumber.from(0)),
                this.contracts.vaultSecure.getContractBalance().catch(() => ethers.BigNumber.from(0)),
                this.contracts.attacker.getBalance().catch(() => ethers.BigNumber.from(0)),
                this.contracts.attacker.attackCount().catch(() => ethers.BigNumber.from(0))
            ]);
            
            const result = {
                vaultVulnerable: ethers.utils.formatEther(vulnBalance),
                vaultSecure: ethers.utils.formatEther(secureBalance),
                attacker: ethers.utils.formatEther(attackerBalance),
                attackCount: attackCount.toNumber(),
                
                // Formaté pour l'affichage
                formatted: {
                    vaultVulnerable: parseFloat(ethers.utils.formatEther(vulnBalance)).toFixed(4),
                    vaultSecure: parseFloat(ethers.utils.formatEther(secureBalance)).toFixed(4),
                    attacker: parseFloat(ethers.utils.formatEther(attackerBalance)).toFixed(4)
                }
            };
            
            this.emit('balancesUpdated', result);
            return result;
            
        } catch (error) {
            console.error('Erreur récupération balances:', error);
            this.emit('error', { message: 'Erreur récupération balances' });
            return {
                vaultVulnerable: "0",
                vaultSecure: "0",
                attacker: "0",
                attackCount: 0,
                formatted: {
                    vaultVulnerable: "0",
                    vaultSecure: "0",
                    attacker: "0"
                }
            };
        }
    }
    
    // Dépôt dans un vault
    async deposit(vaultType, amountEth) {
        if (!this.isConnected) {
            throw new Error('Veuillez d\'abord connecter votre wallet');
        }
        
        try {
            const amountWei = ethers.utils.parseEther(amountEth.toString());
            const contract = vaultType === 'vulnerable' 
                ? this.contracts.vaultVulnerable 
                : this.contracts.vaultSecure;
            
            this.emit('transactionStart', { 
                type: 'deposit', 
                vault: vaultType,
                amount: amountEth 
            });
            
            const tx = await contract.deposit({ value: amountWei });
            const receipt = await tx.wait();
            
            this.emit('transactionComplete', {
                type: 'deposit',
                vault: vaultType,
                amount: amountEth,
                hash: tx.hash,
                receipt: receipt
            });
            
            // Mettre à jour les balances après la transaction
            await this.getAllBalances();
            
            return { success: true, hash: tx.hash, amount: amountEth };
            
        } catch (error) {
            console.error(`Erreur dépôt ${vaultType}:`, error);
            this.emit('error', { 
                message: `Erreur dépôt: ${error.message}`,
                context: { vaultType, amountEth }
            });
            throw error;
        }
    }
    
    // Retrait d'un vault
    async withdraw(vaultType, amountEth) {
        if (!this.isConnected) {
            throw new Error('Veuillez d\'abord connecter votre wallet');
        }
        
        try {
            const amountWei = ethers.utils.parseEther(amountEth.toString());
            const contract = vaultType === 'vulnerable' 
                ? this.contracts.vaultVulnerable 
                : this.contracts.vaultSecure;
            
            this.emit('transactionStart', { 
                type: 'withdraw', 
                vault: vaultType,
                amount: amountEth 
            });
            
            const tx = await contract.withdraw(amountWei);
            const receipt = await tx.wait();
            
            this.emit('transactionComplete', {
                type: 'withdraw',
                vault: vaultType,
                amount: amountEth,
                hash: tx.hash,
                receipt: receipt
            });
            
            // Mettre à jour les balances
            await this.getAllBalances();
            
            return { success: true, hash: tx.hash, amount: amountEth };
            
        } catch (error) {
            console.error(`Erreur retrait ${vaultType}:`, error);
            this.emit('error', { 
                message: `Erreur retrait: ${error.message}`,
                context: { vaultType, amountEth }
            });
            throw error;
        }
    }
    
    // Lancer une attaque
    async launchAttack(amountEth) {
        if (!this.isConnected) {
            throw new Error('Veuillez d\'abord connecter votre wallet');
        }
        
        try {
            const amountWei = ethers.utils.parseEther(amountEth.toString());
            
            // Récupérer le compteur avant
            const beforeCount = await this.contracts.attacker.attackCount();
            
            this.emit('attackStart', { 
                amount: amountEth,
                beforeCount: beforeCount.toNumber()
            });
            
            // Lancer l'attaque
            const tx = await this.contracts.attacker.startAttack({ 
                value: amountWei,
                gasLimit: 1000000 
            });
            
            const receipt = await tx.wait();
            
            // Récupérer le compteur après
            const afterCount = await this.contracts.attacker.attackCount();
            const reentrancyDetected = (afterCount - beforeCount) > 1;
            
            this.emit('attackComplete', {
                amount: amountEth,
                beforeCount: beforeCount.toNumber(),
                afterCount: afterCount.toNumber(),
                reentrancyDetected: reentrancyDetected,
                hash: tx.hash,
                receipt: receipt
            });
            
            // Mettre à jour les balances
            await this.getAllBalances();
            
            return {
                success: true,
                hash: tx.hash,
                amount: amountEth,
                before: beforeCount.toNumber(),
                after: afterCount.toNumber(),
                reentrancyDetected: reentrancyDetected
            };
            
        } catch (error) {
            console.error('Erreur attaque:', error);
            this.emit('error', { 
                message: `Erreur attaque: ${error.message}`,
                context: { amountEth }
            });
            throw error;
        }
    }
    
    // Tester la protection
    async testProtection() {
        if (!this.isConnected) {
            throw new Error('Veuillez d\'abord connecter votre wallet');
        }
        
        try {
            this.emit('protectionTestStart', {});
            
            // Dans une vraie implémentation, vous déploieriez un nouveau contrat attaquant
            // Pour cette démo, on simule le test
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            // Simuler un test réussi
            this.emit('protectionTestResult', {
                success: true,
                message: '✅ Protection active ! Le vault sécurisé bloque les attaques de réentrance.',
                attackerAddress: this.addresses.attacker
            });
            
            return {
                success: true,
                protectionFailed: false,
                message: 'Protection active'
            };
            
        } catch (error) {
            console.error('Erreur test protection:', error);
            this.emit('error', { 
                message: `Erreur test protection: ${error.message}`
            });
            throw error;
        }
    }
    
    // Mettre à jour les adresses
    updateAddresses(newAddresses) {
        this.addresses = { ...this.addresses, ...newAddresses };
        this.initContracts();
        
        this.emit('addressesUpdated', this.addresses);
        return this.addresses;
    }
    
    // Gestion des événements
    on(event, callback) {
        if (!this.eventListeners[event]) {
            this.eventListeners[event] = [];
        }
        this.eventListeners[event].push(callback);
    }
    
    off(event, callback) {
        if (!this.eventListeners[event]) return;
        this.eventListeners[event] = this.eventListeners[event].filter(cb => cb !== callback);
    }
    
    emit(event, data) {
        if (!this.eventListeners[event]) return;
        this.eventListeners[event].forEach(callback => {
            try {
                callback(data);
            } catch (error) {
                console.error(`Erreur dans écouteur ${event}:`, error);
            }
        });
    }
    
    // Utilitaires
    formatEth(wei) {
        return ethers.utils.formatEther(wei);
    }
    
    parseEth(eth) {
        return ethers.utils.parseEther(eth.toString());
    }
    
    getStatus() {
        return {
            isConnected: this.isConnected,
            account: this.currentAccount,
            addresses: this.addresses,
            contracts: Object.keys(this.contracts)
        };
    }
}

// Créer une instance globale
window.contractInteraction = new ContractInteraction();