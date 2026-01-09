// app.js - Interface utilisateur principale
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Démarrage de l\'application...');
    
    // Vérifier si ethers.js est chargé
    if (typeof ethers === 'undefined') {
        showError('Ethers.js n\'est pas chargé. Vérifiez la connexion internet.');
        return;
    }
    
    // Éléments DOM
    const elements = {
        connectBtn: document.getElementById('connectBtn'),
        accountInfo: document.getElementById('accountInfo'),
        accountAddress: document.getElementById('accountAddress'),
        accountBalance: document.getElementById('accountBalance'),
        
        vaultVulnAddress: document.getElementById('vaultVulnAddress'),
        vaultSecureAddress: document.getElementById('vaultSecureAddress'),
        attackerAddress: document.getElementById('attackerAddress'),
        
        vaultVulnBalance: document.getElementById('vaultVulnBalance'),
        vaultSecureBalance: document.getElementById('vaultSecureBalance'),
        attackerBalance: document.getElementById('attackerBalance'),
        attackCount: document.getElementById('attackCount'),
        
        depositVuln: document.getElementById('depositVuln'),
        withdrawVuln: document.getElementById('withdrawVuln'),
        depositSecure: document.getElementById('depositSecure'),
        withdrawSecure: document.getElementById('withdrawSecure'),
        attackBtn: document.getElementById('attackBtn'),
        testProtectionBtn: document.getElementById('testProtectionBtn'),
        
        transactionLog: document.getElementById('transactionLog'),
        status: document.getElementById('status'),
        vulnerability: document.getElementById('vulnerability'),
        protection: document.getElementById('protection')
    };
    
    // Variables d'état
    let isInitialized = false;
    
    // Initialisation
    async function init() {
        try {
            console.log('Initialisation de l\'application...');
            
            // Vérifier MetaMask
            if (typeof window.ethereum === 'undefined') {
                throw new Error('MetaMask n\'est pas détecté. Veuillez l\'installer.');
            }
            
            // Initialiser ContractInteraction
            await window.contractInteraction.init();
            
            // Configurer les écouteurs d'événements
            setupEventListeners();
            
            // Configurer les boutons
            setupButtons();
            
            // Mettre à jour les adresses affichées
            updateAddressesDisplay();
            
            // Vérifier si déjà connecté
            await checkExistingConnection();
            
            isInitialized = true;
            console.log('✅ Application initialisée avec succès');
            
            logTransaction('✅ Application prête');
            updateStatus('Prêt', '#38a169');
            
        } catch (error) {
            console.error('❌ Erreur initialisation:', error);
            logTransaction(`❌ Erreur initialisation: ${error.message}`);
            showError(`Impossible de démarrer l'application: ${error.message}`);
        }
    }
    
    // Configurer les écouteurs d'événements
    function setupEventListeners() {
        const ci = window.contractInteraction;
        
        // Événement de connexion
        ci.on('connected', (data) => {
            updateAccountDisplay(data);
            logTransaction(`✅ Connecté: ${data.shortAddress}`);
        });
        
        // Événement de balances mises à jour
        ci.on('balancesUpdated', (balances) => {
            updateBalancesDisplay(balances);
        });
        
        // Événement de transaction
        ci.on('transactionStart', (data) => {
            const action = data.type === 'deposit' ? 'Dépôt' : 'Retrait';
            logTransaction(`⏳ ${action} de ${data.amount} ETH sur ${data.vault}`);
            updateStatus(`${action} en cours...`, '#d69e2e');
        });
        
        ci.on('transactionComplete', (data) => {
            const action = data.type === 'deposit' ? 'Dépôt' : 'Retrait';
            logTransaction(`✅ ${action} réussi! Hash: ${data.hash.substring(0, 10)}...`);
            updateStatus('Transaction terminée', '#38a169');
        });
        
        // Événement d'attaque
        ci.on('attackStart', (data) => {
            logTransaction(`🔴 Lancement attaque avec ${data.amount} ETH...`);
            updateStatus('Attaque en cours...', '#e53e3e');
        });
        
        ci.on('attackComplete', (data) => {
            logTransaction(`🎯 Attaque terminée! Appels: ${data.beforeCount} → ${data.afterCount}`);
            
            if (data.reentrancyDetected) {
                elements.vulnerability.textContent = '✅ OUI (vulnérabilité exploitée)';
                elements.vulnerability.style.color = '#38a169';
                logTransaction('⚡ VULNÉRABILITÉ CONFIRMÉE !');
            } else {
                elements.vulnerability.textContent = '❌ NON';
                elements.vulnerability.style.color = '#e53e3e';
            }
            
            updateStatus('Attaque terminée', '#38a169');
        });
        
        // Événement de test de protection
        ci.on('protectionTestStart', () => {
            logTransaction('🛡️ Test de protection en cours...');
            updateStatus('Test protection...', '#d69e2e');
        });
        
        ci.on('protectionTestResult', (data) => {
            logTransaction(data.message);
            
            if (data.success) {
                elements.protection.textContent = '✅ OUI (attaque bloquée)';
                elements.protection.style.color = '#38a169';
            } else {
                elements.protection.textContent = '❌ NON (attaque réussie)';
                elements.protection.style.color = '#e53e3e';
            }
            
            updateStatus('Test terminé', '#38a169');
        });
        
        // Événement d'erreur
        ci.on('error', (data) => {
            logTransaction(`❌ ${data.message}`);
            showError(data.message);
            updateStatus('Erreur', '#e53e3e');
        });
    }
    
    // Configurer les boutons
    function setupButtons() {
        // Bouton de connexion
        elements.connectBtn.addEventListener('click', handleConnect);
        
        // Boutons de dépôt/retrait
        elements.depositVuln.addEventListener('click', () => handleDeposit('vulnerable'));
        elements.withdrawVuln.addEventListener('click', () => handleWithdraw('vulnerable'));
        elements.depositSecure.addEventListener('click', () => handleDeposit('secure'));
        elements.withdrawSecure.addEventListener('click', () => handleWithdraw('secure'));
        
        // Bouton d'attaque
        elements.attackBtn.addEventListener('click', handleAttack);
        
        // Bouton test protection
        elements.testProtectionBtn.addEventListener('click', handleTestProtection);
    }
    
    // Vérifier la connexion existante
    async function checkExistingConnection() {
        try {
            if (typeof window.ethereum !== 'undefined') {
                const accounts = await window.ethereum.request({ method: 'eth_accounts' });
                if (accounts.length > 0) {
                    await handleConnect();
                }
            }
        } catch (error) {
            console.error('Erreur vérification connexion:', error);
        }
    }
    
    // Gérer la connexion
    async function handleConnect() {
        try {
            elements.connectBtn.disabled = true;
            elements.connectBtn.textContent = 'Connexion...';
            
            await window.contractInteraction.connectWallet();
            
            // Récupérer les infos du compte
            const accountInfo = await window.contractInteraction.getAccountInfo();
            if (accountInfo) {
                updateAccountDisplay(accountInfo);
            }
            
            // Mettre à jour les balances
            await updateBalances();
            
        } catch (error) {
            console.error('Erreur connexion:', error);
            logTransaction(`❌ Erreur connexion: ${error.message}`);
            
            elements.connectBtn.disabled = false;
            elements.connectBtn.textContent = '🔌 Connecter MetaMask';
            elements.connectBtn.classList.add('connect');
        }
    }
    
    // Gérer le dépôt
    async function handleDeposit(vaultType) {
        const inputId = vaultType === 'vulnerable' ? 'depositVulnAmount' : 'depositSecureAmount';
        const input = document.getElementById(inputId);
        
        if (!input) {
            showError('Champ de saisie non trouvé');
            return;
        }
        
        const amount = parseFloat(input.value);
        if (!amount || amount <= 0) {
            showError('Veuillez entrer un montant valide (ex: 0.1)');
            return;
        }
        
        try {
            await window.contractInteraction.deposit(vaultType, amount);
            input.value = ''; // Réinitialiser le champ
        } catch (error) {
            console.error(`Erreur dépôt ${vaultType}:`, error);
        }
    }
    
    // Gérer le retrait
    async function handleWithdraw(vaultType) {
        const inputId = vaultType === 'vulnerable' ? 'withdrawVulnAmount' : 'withdrawSecureAmount';
        const input = document.getElementById(inputId);
        
        if (!input) {
            showError('Champ de saisie non trouvé');
            return;
        }
        
        const amount = parseFloat(input.value);
        if (!amount || amount <= 0) {
            showError('Veuillez entrer un montant valide (ex: 0.1)');
            return;
        }
        
        try {
            await window.contractInteraction.withdraw(vaultType, amount);
            input.value = ''; // Réinitialiser le champ
        } catch (error) {
            console.error(`Erreur retrait ${vaultType}:`, error);
        }
    }
    
    // Gérer l'attaque
    async function handleAttack() {
        const input = document.getElementById('attackAmount');
        const amount = parseFloat(input?.value || 1);
        
        if (!amount || amount <= 0) {
            showError('Veuillez entrer un montant valide pour l\'attaque');
            return;
        }
        
        try {
            await window.contractInteraction.launchAttack(amount);
        } catch (error) {
            console.error('Erreur attaque:', error);
        }
    }
    
    // Gérer le test de protection
    async function handleTestProtection() {
        try {
            await window.contractInteraction.testProtection();
        } catch (error) {
            console.error('Erreur test protection:', error);
        }
    }
    
    // Mettre à jour l'affichage du compte
    function updateAccountDisplay(accountInfo) {
        if (accountInfo.shortAddress) {
            elements.accountAddress.textContent = accountInfo.shortAddress;
        } else if (accountInfo.address) {
            const addr = accountInfo.address;
            elements.accountAddress.textContent = `${addr.substring(0, 6)}...${addr.substring(38)}`;
        }
        
        if (accountInfo.formattedBalance) {
            elements.accountBalance.textContent = accountInfo.formattedBalance;
        } else if (accountInfo.balance) {
            elements.accountBalance.textContent = parseFloat(accountInfo.balance).toFixed(4);
        }
        
        elements.accountInfo.classList.remove('hidden');
        elements.connectBtn.textContent = '✅ Connecté';
        elements.connectBtn.classList.remove('connect');
        elements.connectBtn.disabled = false;
    }
    
    // Mettre à jour les adresses affichées
    function updateAddressesDisplay() {
        const addresses = window.contractInteraction.addresses;
        if (addresses) {
            elements.vaultVulnAddress.textContent = addresses.vaultVulnerable || 'Non défini';
            elements.vaultSecureAddress.textContent = addresses.vaultSecure || 'Non défini';
            elements.attackerAddress.textContent = addresses.attacker || 'Non défini';
        }
    }
    
    // Mettre à jour les balances
    async function updateBalances() {
        try {
            const balances = await window.contractInteraction.getAllBalances();
            updateBalancesDisplay(balances);
        } catch (error) {
            console.error('Erreur mise à jour balances:', error);
        }
    }
    
    // Mettre à jour l'affichage des balances
    function updateBalancesDisplay(balances) {
        if (!balances) return;
        
        if (balances.formatted) {
            elements.vaultVulnBalance.textContent = balances.formatted.vaultVulnerable || '0';
            elements.vaultSecureBalance.textContent = balances.formatted.vaultSecure || '0';
            elements.attackerBalance.textContent = balances.formatted.attacker || '0';
        } else {
            elements.vaultVulnBalance.textContent = balances.vaultVulnerable || '0';
            elements.vaultSecureBalance.textContent = balances.vaultSecure || '0';
            elements.attackerBalance.textContent = balances.attacker || '0';
        }
        
        elements.attackCount.textContent = balances.attackCount || 0;
    }
    
    // Mettre à jour le statut
    function updateStatus(message, color) {
        elements.status.textContent = message;
        elements.status.style.color = color;
    }
    
    // Journal des transactions
    function logTransaction(message) {
        const log = elements.transactionLog;
        if (!log) return;
        
        const entry = document.createElement('div');
        const timestamp = new Date().toLocaleTimeString();
        entry.textContent = `[${timestamp}] ${message}`;
        log.insertBefore(entry, log.firstChild);
        
        // Limiter à 20 entrées
        while (log.children.length > 20) {
            log.removeChild(log.lastChild);
        }
    }
    
    // Afficher une erreur
    function showError(message) {
        console.error('Erreur:', message);
        logTransaction(`❌ ${message}`);
        
        // Afficher une notification temporaire
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-notification';
        errorDiv.textContent = message;
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #e53e3e;
            color: white;
            padding: 15px;
            border-radius: 5px;
            z-index: 1000;
            max-width: 300px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.2);
            animation: fadeIn 0.3s ease-out;
        `;
        
        document.body.appendChild(errorDiv);
        
        // Supprimer après 5 secondes
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 5000);
    }
    
    // Auto-refresh des balances toutes les 10 secondes
    setInterval(() => {
        if (window.contractInteraction && window.contractInteraction.isConnected) {
            updateBalances();
        }
    }, 10000);
    
    // Démarrer l'application
    await init();
});