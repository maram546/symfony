const readline = require("readline");
const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

// Pour les graphiques ASCII
const Chart = require("ascii-chart");

async function ask(rl, question) {
  return new Promise((resolve) => rl.question(question, resolve));
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

class DemoResults {
  constructor() {
    this.steps = [];
    this.vaultVulnerableBalances = [];
    this.vaultSecureBalances = [];
    this.attackerBalances = [];
    this.timestamps = [];
    this.startTime = Date.now();
  }

  addStep(step, description, balances) {
    const timestamp = ((Date.now() - this.startTime) / 1000).toFixed(1);
    this.steps.push({
      step,
      description,
      timestamp: `${timestamp}s`,
      vaultVulnerable: balances.vaultVulnerable,
      vaultSecure: balances.vaultSecure,
      attacker: balances.attacker
    });
    
    this.vaultVulnerableBalances.push(parseFloat(balances.vaultVulnerable));
    this.vaultSecureBalances.push(parseFloat(balances.vaultSecure));
    this.attackerBalances.push(parseFloat(balances.attacker));
    this.timestamps.push(timestamp);
  }

  generateReport() {
    const report = {
      title: "Rapport d'Attaque de Réentrance",
      date: new Date().toISOString(),
      steps: this.steps,
      summary: {
        totalSteps: this.steps.length,
        vulnerabilitiesFound: this.steps.filter(s => s.description.includes("vulnérabilité")).length,
        protectionsTested: this.steps.filter(s => s.description.includes("protection")).length,
        finalBalances: this.steps[this.steps.length - 1]
      }
    };

    const filename = `reentrancy-report-${Date.now()}.json`;
    fs.writeFileSync(filename, JSON.stringify(report, null, 2));
    
    // Générer un rapport texte lisible
    const textReport = this.generateTextReport();
    fs.writeFileSync(filename.replace('.json', '.txt'), textReport);
    
    return filename;
  }

  generateTextReport() {
    let report = "=".repeat(80) + "\n";
    report += "RAPPORT D'ATTAQUE DE RÉENTRANCE\n";
    report += "=".repeat(80) + "\n\n";
    
    report += "Date : " + new Date().toLocaleString() + "\n";
    report += "Nombre d'étapes : " + this.steps.length + "\n\n";
    
    report += "ÉTAPES DE LA DÉMONSTRATION :\n";
    report += "-".repeat(80) + "\n";
    
    this.steps.forEach((s, i) => {
      report += `${i + 1}. [${s.timestamp}] ${s.description}\n`;
      report += `   Vault Vulnérable: ${s.vaultVulnerable} ETH\n`;
      report += `   Vault Sécurisé: ${s.vaultSecure} ETH\n`;
      report += `   Attaquant: ${s.attacker} ETH\n`;
      report += "\n";
    });
    
    // Graphique ASCII
    report += "\n" + "ÉVOLUTION DES SOLDES :\n";
    report += "-".repeat(80) + "\n";
    
    // Créer un graphique simple
    const maxLength = 50;
    const maxBalance = Math.max(
      ...this.vaultVulnerableBalances,
      ...this.vaultSecureBalances,
      ...this.attackerBalances
    );
    
    report += "Légende : [V] Vault Vulnérable | [S] Vault Sécurisé | [A] Attaquant\n\n";
    
    for (let i = 0; i < this.steps.length; i++) {
      report += `Étape ${i + 1}: `;
      
      const vBars = "█".repeat(Math.round(this.vaultVulnerableBalances[i] / maxBalance * maxLength));
      const sBars = "█".repeat(Math.round(this.vaultSecureBalances[i] / maxBalance * maxLength));
      const aBars = "█".repeat(Math.round(this.attackerBalances[i] / maxBalance * maxLength));
      
      report += `V[${vBars}] S[${sBars}] A[${aBars}]\n`;
    }
    
    report += "\n" + "ANALYSE FINALE :\n";
    report += "-".repeat(80) + "\n";
    
    const last = this.steps[this.steps.length - 1];
    const first = this.steps[0];
    
    const vulnLoss = parseFloat(first.vaultVulnerable) - parseFloat(last.vaultVulnerable);
    const secureLoss = parseFloat(first.vaultSecure) - parseFloat(last.vaultSecure);
    const attackerGain = parseFloat(last.attacker) - parseFloat(first.attacker);
    
    report += `Vault Vulnérable : ${vulnLoss >= 0 ? "PERTE" : "GAIN"} de ${Math.abs(vulnLoss).toFixed(2)} ETH\n`;
    report += `Vault Sécurisé  : ${secureLoss >= 0 ? "PERTE" : "GAIN"} de ${Math.abs(secureLoss).toFixed(2)} ETH\n`;
    report += `Attaquant       : GAIN de ${attackerGain.toFixed(2)} ETH\n\n`;
    
    report += "CONCLUSION :\n";
    report += (vulnLoss > 0 ? "✅ Vulnérabilité confirmée\n" : "❌ Aucune vulnérabilité détectée\n");
    report += (secureLoss <= 0 ? "✅ Protection efficace\n" : "❌ Protection inefficace\n");
    
    report += "\n" + "=".repeat(80);
    
    return report;
  }

  displayComparisonTable() {
    console.log("\n" + "═".repeat(100));
    console.log("📊 TABLEAU COMPARATIF EN TEMPS RÉEL");
    console.log("═".repeat(100));
    
    const headers = ["Étape", "Description", "V. Vulnérable", "V. Sécurisé", "Attaquant", "Temps"];
    const rows = this.steps.map((s, i) => [
      (i + 1).toString(),
      s.description.substring(0, 20) + (s.description.length > 20 ? "..." : ""),
      s.vaultVulnerable + " ETH",
      s.vaultSecure + " ETH",
      s.attacker + " ETH",
      s.timestamp
    ]);
    
    // Calculer les largeurs de colonnes
    const colWidths = headers.map((h, i) => 
      Math.max(h.length, ...rows.map(r => r[i].toString().length)) + 2
    );
    
    // Afficher l'en-tête
    console.log(
      headers.map((h, i) => h.padEnd(colWidths[i])).join("│ ")
    );
    console.log("─".repeat(colWidths.reduce((a, b) => a + b) + colWidths.length * 2));
    
    // Afficher les données
    rows.forEach(row => {
      console.log(
        row.map((cell, i) => cell.toString().padEnd(colWidths[i])).join("│ ")
      );
    });
    
    console.log("═".repeat(100));
  }
}

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  console.log("🎯 INTERFACE INTERACTIVE AVANCÉE - ATTAQUE DE RÉENTRANCE");
  console.log("=".repeat(60) + "\n");

  const demoResults = new DemoResults();
  let vulnerableVault, secureVault, attacker;
  let owner, user;

  // ============ MENU PRINCIPAL ============
  while (true) {
    console.log("\n" + "=".repeat(60));
    console.log("📋 MENU PRINCIPAL");
    console.log("=".repeat(60));
    console.log(`
1️⃣  MODE DÉMO GUIDÉ (Pas à pas avec explications)
2️⃣  MODE INTERACTIF (Actions manuelles)
3️⃣  AFFICHER LE TABLEAU COMPARATIF
4️⃣  GÉNÉRER LE RAPPORT DE TEST
5️⃣  VISUALISER LES FLUX DE FONDS
6️⃣  QUITTER
`);
    console.log("=".repeat(60));

    const mainChoice = await ask(rl, "🔘 Votre choix : ");

    switch (mainChoice) {
      case "1":
        await guidedDemo(rl, demoResults);
        break;
      case "2":
        await interactiveMode(rl, demoResults);
        break;
      case "3":
        if (demoResults.steps.length > 0) {
          demoResults.displayComparisonTable();
        } else {
          console.log("❌ Aucune donnée disponible. Lancez d'abord une démonstration.");
        }
        break;
      case "4":
        if (demoResults.steps.length > 0) {
          const filename = demoResults.generateReport();
          console.log(`✅ Rapport généré : ${filename}`);
          console.log(`   Fichier texte : ${filename.replace('.json', '.txt')}`);
          
          // Afficher un aperçu
          console.log("\n📄 APERÇU DU RAPPORT :");
          const textReport = demoResults.generateTextReport();
          const lines = textReport.split('\n');
          for (let i = 0; i < Math.min(20, lines.length); i++) {
            console.log(lines[i]);
          }
          if (lines.length > 20) {
            console.log("... (rapport complet dans le fichier)");
          }
        } else {
          console.log("❌ Aucune donnée à exporter. Lancez d'abord une démonstration.");
        }
        break;
      case "5":
        if (demoResults.steps.length > 0) {
          await visualizeFundFlows(demoResults);
        } else {
          console.log("❌ Aucune donnée à visualiser. Lancez d'abord une démonstration.");
        }
        break;
      case "6":
        console.log("\n👋 Au revoir !");
        rl.close();
        process.exit(0);
      default:
        console.log("❌ Choix invalide.");
    }
  }
}

async function guidedDemo(rl, demoResults) {
  console.log("\n" + "🌟".repeat(30));
  console.log("MODE DÉMO GUIDÉ - ATTAQUE DE RÉENTRANCE");
  console.log("🌟".repeat(30) + "\n");

  console.log("Cette démonstration vous guide pas à pas à travers :");
  console.log("1. Le déploiement des contrats");
  console.log("2. La vulnérabilité de réentrance");
  console.log("3. La protection contre cette attaque");
  console.log("4. L'analyse des résultats\n");

  const proceed = await ask(rl, "Prêt à commencer ? (oui/non) : ");
  if (proceed.toLowerCase() !== 'oui') {
    console.log("Démo annulée.");
    return;
  }

  // ============ ÉTAPE 1: DÉPLOIEMENT ============
  console.log("\n" + "📦".repeat(20));
  console.log("ÉTAPE 1 : DÉPLOIEMENT DES CONTRATS");
  console.log("📦".repeat(20));

  console.log("\n⏳ Déploiement en cours...");
  await sleep(1000);

  const accounts = await hre.ethers.getSigners();
  const owner = accounts[0];
  const user = accounts[1];

  const VaultVulnerable = await hre.ethers.getContractFactory("VaultVulnerable");
  const VaultSecure = await hre.ethers.getContractFactory("VaultSecure");
  const Attacker = await hre.ethers.getContractFactory("Attacker");

  const vulnerableVault = await VaultVulnerable.deploy();
  const secureVault = await VaultSecure.deploy();
  const attacker = await Attacker.deploy(await vulnerableVault.getAddress());

  console.log("✅ Contrats déployés avec succès !");
  console.log(`   Vault Vulnérable : ${await vulnerableVault.getAddress()}`);
  console.log(`   Vault Sécurisé   : ${await secureVault.getAddress()}`);
  console.log(`   Contrat Attaquant: ${await attacker.getAddress()}`);

  // ============ ÉTAPE 2: DÉPÔTS INITIAUX ============
  console.log("\n" + "💰".repeat(20));
  console.log("ÉTAPE 2 : DÉPÔTS INITIAUX");
  console.log("💰".repeat(20));

  console.log("\n💡 Explication : Nous déposons 3 ETH dans chaque vault");
  console.log("   pour simuler des fonds utilisateur.");

  await sleep(1500);

  console.log("\n⏳ Dépôt de 3 ETH dans le Vault Vulnérable...");
  await vulnerableVault.deposit({ value: hre.ethers.parseEther("3") });
  
  console.log("⏳ Dépôt de 3 ETH dans le Vault Sécurisé...");
  await secureVault.deposit({ value: hre.ethers.parseEther("3") });

  // Enregistrer l'état initial
  const initialBalances = {
    vaultVulnerable: hre.ethers.formatEther(await vulnerableVault.getContractBalance()),
    vaultSecure: hre.ethers.formatEther(await secureVault.getContractBalance()),
    attacker: hre.ethers.formatEther(await attacker.getBalance())
  };

  demoResults.addStep(1, "Déploiement et dépôts initiaux", initialBalances);

  console.log("\n✅ Dépôts effectués !");
  console.log("   Vault Vulnérable : 3.0 ETH");
  console.log("   Vault Sécurisé   : 3.0 ETH");

  // ============ ÉTAPE 3: EXPLICATION DE LA VULNÉRABILITÉ ============
  console.log("\n" + "🔍".repeat(20));
  console.log("ÉTAPE 3 : ANALYSE DE LA VULNÉRABILITÉ");
  console.log("🔍".repeat(20));

  console.log("\n📖 Le problème dans VaultVulnerable.sol :");
  console.log(`
  function withdraw(uint256 _amount) external {
    require(balances[msg.sender] >= _amount);
    
    // ⚠️  VULNÉRABILITÉ : call() avant mise à jour !
    (bool success, ) = msg.sender.call{value: _amount}("");
    require(success);
    
    // ❌ Mise à jour trop tardive
    balances[msg.sender] -= _amount;
  }
  `);

  console.log("\n💡 L'attaquant peut exploiter ceci avec :");
  console.log(`
  receive() external payable {
    // ⚡ Rappel récursif de withdraw()
    vault.withdraw(1 ether);
  }
  `);

  await ask(rl, "\n📝 Appuyez sur Entrée pour continuer...");

  // ============ ÉTAPE 4: DÉMONSTRATION DE L'ATTAQUE ============
  console.log("\n" + "⚡".repeat(20));
  console.log("ÉTAPE 4 : DÉMONSTRATION DE L'ATTAQUE");
  console.log("⚡".repeat(20));

  console.log("\n🎯 L'attaquant va :");
  console.log("   1. Dépôt 1.0 ETH dans le vault");
  console.log("   2. Retirer 1.0 ETH (déclenche receive())");
  console.log("   3. receive() rappelle withdraw() si possible");

  const confirmAttack = await ask(rl, "\n🔴 Lancer l'attaque ? (oui/non) : ");
  
  if (confirmAttack.toLowerCase() === 'oui') {
    console.log("\n⏳ Lancement de l'attaque...");
    await sleep(1000);
    
    try {
      const tx = await attacker.startAttack({ 
        value: hre.ethers.parseEther("1"),
        gasLimit: 1000000 
      });
      await tx.wait();
      
      const attackCount = await attacker.attackCount();
      const postAttackBalances = {
        vaultVulnerable: hre.ethers.formatEther(await vulnerableVault.getContractBalance()),
        vaultSecure: hre.ethers.formatEther(await secureVault.getContractBalance()),
        attacker: hre.ethers.formatEther(await attacker.getBalance())
      };
      
      demoResults.addStep(2, "Attaque sur vault vulnérable", postAttackBalances);
      
      console.log("\n🎯 RÉSULTATS DE L'ATTAQUE :");
      console.log(`   ✅ Appels réentrants : ${attackCount}`);
      console.log(`   ✅ Solde attaquant : ${postAttackBalances.attacker} ETH`);
      console.log(`   ✅ Solde vault vulnérable : ${postAttackBalances.vaultVulnerable} ETH`);
      
      if (attackCount > 1) {
        console.log("\n🔴 VULNÉRABILITÉ CONFIRMÉE !");
        console.log(`   L'attaquant a fait ${attackCount} appels récursifs`);
        console.log(`   Profit : ${(parseFloat(postAttackBalances.attacker) - 1).toFixed(2)} ETH`);
      }
    } catch (error) {
      console.log("❌ Erreur lors de l'attaque :", error.message);
    }
  } else {
    console.log("Attaque annulée.");
  }

  await ask(rl, "\n📝 Appuyez sur Entrée pour continuer...");

  // ============ ÉTAPE 5: DÉMONSTRATION DE LA PROTECTION ============
  console.log("\n" + "🛡️".repeat(20));
  console.log("ÉTAPE 5 : DÉMONSTRATION DE LA PROTECTION");
  console.log("🛡️".repeat(20));

  console.log("\n📖 La solution dans VaultSecure.sol :");
  console.log(`
  modifier noReentrant() {
    require(!locked, "No reentrancy");
    locked = true;
    _;
    locked = false;
  }
  
  function withdraw(uint256 _amount) external noReentrant {
    require(balances[msg.sender] >= _amount);
    
    // ✅ CORRECT : mise à jour avant l'appel
    balances[msg.sender] -= _amount;
    
    // ✅ Interaction après mise à jour
    (bool success, ) = msg.sender.call{value: _amount}("");
    require(success);
  }
  `);

  console.log("\n🔄 Pattern Check-Effects-Interaction :");
  console.log("   1. CHECK   : Vérifier les conditions");
  console.log("   2. EFFECTS : Mettre à jour l'état interne");
  console.log("   3. INTERACTION : Faire les appels externes");

  await sleep(2000);

  console.log("\n🔬 Test de la protection...");
  
  // Créer un nouvel attaquant pour le vault sécurisé
  const AttackerFactory = await hre.ethers.getContractFactory("Attacker");
  const attackerForSecure = await AttackerFactory.deploy(await secureVault.getAddress());

  console.log("\n⏳ Tentative d'attaque sur le vault sécurisé...");
  
  try {
    await attackerForSecure.startAttack({ 
      value: hre.ethers.parseEther("1"),
      gasLimit: 1000000 
    });
    console.log("❌ ATTENTION : L'attaque a réussi !");
  } catch (error) {
    console.log("✅ SUCCÈS : Attaque bloquée !");
    console.log("   Le modificateur 'noReentrant' a fonctionné");
  }

  const postProtectionBalances = {
    vaultVulnerable: hre.ethers.formatEther(await vulnerableVault.getContractBalance()),
    vaultSecure: hre.ethers.formatEther(await secureVault.getContractBalance()),
    attacker: hre.ethers.formatEther(await attacker.getBalance())
  };

  demoResults.addStep(3, "Test de protection du vault sécurisé", postProtectionBalances);

  // ============ ÉTAPE 6: ANALYSE COMPARATIVE ============
  console.log("\n" + "📊".repeat(20));
  console.log("ÉTAPE 6 : ANALYSE COMPARATIVE");
  console.log("📊".repeat(20));

  console.log("\n" + "═".repeat(60));
  console.log("COMPARAISON DES RÉSULTATS");
  console.log("═".repeat(60));

  const initial = demoResults.steps[0];
  const afterAttack = demoResults.steps[1];
  const afterProtection = demoResults.steps[2];

  console.log("\n🔴 VAULT VULNÉRABLE :");
  console.log(`   Départ   : ${initial.vaultVulnerable} ETH`);
  console.log(`   Après attaque : ${afterAttack.vaultVulnerable} ETH`);
  console.log(`   Perte    : ${(parseFloat(initial.vaultVulnerable) - parseFloat(afterAttack.vaultVulnerable)).toFixed(2)} ETH`);

  console.log("\n🟢 VAULT SÉCURISÉ :");
  console.log(`   Départ   : ${initial.vaultSecure} ETH`);
  console.log(`   Après test : ${afterProtection.vaultSecure} ETH`);
  console.log(`   Perte    : ${(parseFloat(initial.vaultSecure) - parseFloat(afterProtection.vaultSecure)).toFixed(2)} ETH`);

  console.log("\n🎯 ATTAQUANT :");
  console.log(`   Départ   : ${initial.attacker} ETH`);
  console.log(`   Final    : ${afterProtection.attacker} ETH`);
  console.log(`   Gain     : ${(parseFloat(afterProtection.attacker) - parseFloat(initial.attacker)).toFixed(2)} ETH`);

  console.log("\n" + "═".repeat(60));

  // ============ ÉTAPE 7: CONCLUSION ============
  console.log("\n" + "🏆".repeat(20));
  console.log("ÉTAPE 7 : CONCLUSION ET BONNES PRATIQUES");
  console.log("🏆".repeat(20));

  console.log("\n💡 LEÇONS APPRISES :");
  console.log("   1. ✅ Toujours utiliser Check-Effects-Interaction");
  console.log("   2. ✅ Implémenter des gardes contre la réentrance");
  console.log("   3. ✅ Tester les scénarios d'attaque");
  console.log("   4. ✅ Auditer le code avant le déploiement");

  console.log("\n🛡️ BONNES PRATIQUES :");
  console.log("   • Utiliser OpenZeppelin's ReentrancyGuard");
  console.log("   • Limiter le gaz dans les appels externes");
  console.log("   • Préférer transfer() pour les petits montants");
  console.log("   • Mettre à jour l'état avant tout appel externe");

  console.log("\n" + "🎉".repeat(30));
  console.log("DÉMONSTRATION TERMINÉE AVEC SUCCÈS !");
  console.log("🎉".repeat(30));

  // Afficher le tableau comparatif
  demoResults.displayComparisonTable();

  // Proposer de générer un rapport
  const generateReport = await ask(rl, "\n📄 Générer un rapport de cette démonstration ? (oui/non) : ");
  if (generateReport.toLowerCase() === 'oui') {
    const filename = demoResults.generateReport();
    console.log(`✅ Rapport généré : ${filename}`);
  }
}

async function interactiveMode(rl, demoResults) {
  console.log("\n" + "🎮".repeat(20));
  console.log("MODE INTERACTIF");
  console.log("🎮".repeat(20));

  // Cette fonction est similaire à l'ancien script interact.js
  // mais enregistre les résultats dans demoResults
  console.log("\n⚠️  Ce mode est similaire au script interact.js précédent.");
  console.log("   Toutes les actions seront enregistrées pour l'analyse.");
  
  const proceed = await ask(rl, "Continuer ? (oui/non) : ");
  if (proceed.toLowerCase() !== 'oui') return;
  
  console.log("\n⏳ Chargement du mode interactif...");
  // Ici, vous pourriez appeler l'ancienne fonction interactive
  // avec enregistrement des résultats
}

async function visualizeFundFlows(demoResults) {
  console.log("\n" + "📈".repeat(20));
  console.log("VISUALISATION DES FLUX DE FONDS");
  console.log("📈".repeat(20));

  if (demoResults.steps.length < 2) {
    console.log("❌ Pas assez de données pour la visualisation.");
    return;
  }

  console.log("\nÉVOLUTION DES SOLDES :\n");

  // Créer un graphique ASCII simple
  const maxSteps = Math.min(demoResults.steps.length, 10);
  const dataV = demoResults.vaultVulnerableBalances.slice(0, maxSteps);
  const dataS = demoResults.vaultSecureBalances.slice(0, maxSteps);
  const dataA = demoResults.attackerBalances.slice(0, maxSteps);

  console.log("Vault Vulnérable :");
  console.log(Chart(dataV, { width: 60, height: 10 }));

  console.log("\nVault Sécurisé :");
  console.log(Chart(dataS, { width: 60, height: 10 }));

  console.log("\nAttaquant :");
  console.log(Chart(dataA, { width: 60, height: 10 }));

  // Diagramme de flux
  console.log("\n" + "🔄".repeat(20));
  console.log("DIAGRAMME DES FLUX");
  console.log("🔄".repeat(20));

  const initial = demoResults.steps[0];
  const final = demoResults.steps[demoResults.steps.length - 1];

  const vulnFlow = parseFloat(initial.vaultVulnerable) - parseFloat(final.vaultVulnerable);
  const secureFlow = parseFloat(initial.vaultSecure) - parseFloat(final.vaultSecure);
  const attackerFlow = parseFloat(final.attacker) - parseFloat(initial.attacker);

  console.log("\nFlux nets (ETH) :");
  console.log(`   Vault Vulnérable → Attaquant : ${vulnFlow > 0 ? vulnFlow.toFixed(2) : "0.00"}`);
  console.log(`   Vault Sécurisé → Attaquant   : ${secureFlow > 0 ? secureFlow.toFixed(2) : "0.00"}`);
  console.log(`   Total volé                   : ${(vulnFlow + secureFlow).toFixed(2)}`);

  // Diagramme ASCII
  console.log("\nReprésentation des flux :");
  console.log("   Vault Vulnérable");
  console.log("         ↓");
  console.log("   [████".slice(0, Math.max(1, Math.round(vulnFlow * 10))) + "]");
  console.log("         ↓");
  console.log("   Attaquant ←" + (secureFlow > 0 ? "← Vault Sécurisé" : ""));
}

// Installation du package ascii-chart si nécessaire
function checkDependencies() {
  try {
    require("ascii-chart");
  } catch (e) {
    console.log("\n⚠️  Installation du package ascii-chart...");
    console.log("   Exécutez : npm install ascii-chart");
    console.log("   Ou utilisez le mode sans visualisation.");
    return false;
  }
  return true;
}

// Point d'entrée principal
async function run() {
  if (!checkDependencies()) {
    console.log("⚠️  Mode limité sans visualisation.");
  }
  
  main().catch((err) => {
    console.error("💥 ERREUR FATALE :", err);
    process.exit(1);
  });
}

run();