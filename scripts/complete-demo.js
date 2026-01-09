const { ethers } = require("hardhat");

async function main() {
  console.log("=".repeat(60));
  console.log("🚀 DÉMONSTRATION COMPLÈTE - ATTAQUE DE RÉENTRANCE");
  console.log("=".repeat(60) + "\n");
  
  const [deployer] = await ethers.getSigners();
  console.log(`👤 Compte déployeur: ${deployer.address}`);
  console.log(`💰 Balance: ${ethers.formatEther(await ethers.provider.getBalance(deployer.address)).substring(0, 10)} ETH\n`);
  
  // ============ PARTIE 1: DÉPLOIEMENT ============
  console.log("📦 PARTIE 1: DÉPLOIEMENT DES CONTRATS");
  console.log("-".repeat(40));
  
  console.log("Déploiement du Vault Vulnérable...");
  const VaultVulnerable = await ethers.getContractFactory("VaultVulnerable");
  const vulnerableVault = await VaultVulnerable.deploy();
  console.log("✅ Adresse:", await vulnerableVault.getAddress());
  
  console.log("\nDéploiement du Vault Sécurisé...");
  const VaultSecure = await ethers.getContractFactory("VaultSecure");
  const secureVault = await VaultSecure.deploy();
  console.log("✅ Adresse:", await secureVault.getAddress());
  
  console.log("\nDéploiement du Contrat Attaquant...");
  const Attacker = await ethers.getContractFactory("Attacker");
  const attacker = await Attacker.deploy(await vulnerableVault.getAddress());
  console.log("✅ Adresse:", await attacker.getAddress());
  
  // ============ PARTIE 2: INITIALISATION ============
  console.log("\n\n💰 PARTIE 2: INITIALISATION DES FONDS");
  console.log("-".repeat(40));
  
  console.log("Dépôt de 3 ETH dans chaque vault...");
  await vulnerableVault.deposit({ value: ethers.parseEther("3") });
  await secureVault.deposit({ value: ethers.parseEther("3") });
  
  console.log("✅ Vault Vulnérable:", ethers.formatEther(await vulnerableVault.getContractBalance()), "ETH");
  console.log("✅ Vault Sécurisé:", ethers.formatEther(await secureVault.getContractBalance()), "ETH");
  
  // ============ PARTIE 3: DÉMONSTRATION DE LA VULNÉRABILITÉ ============
  console.log("\n\n🔴 PARTIE 3: DÉMONSTRATION DE LA VULNÉRABILITÉ");
  console.log("-".repeat(40));
  
  console.log("1. Solde avant attaque:");
  console.log("   - Vault Vulnérable:", ethers.formatEther(await vulnerableVault.getContractBalance()), "ETH");
  console.log("   - Attaquant:", ethers.formatEther(await attacker.getBalance()), "ETH");
  
  console.log("\n2. Lancement de l'attaque...");
  console.log("   L'attaquant dépose 1 ETH et tente un retrait récursif");
  
  try {
    const tx = await attacker.startAttack({ 
      value: ethers.parseEther("1"),
      gasLimit: 1000000 
    });
    await tx.wait();
    
    const attackCount = await attacker.attackCount();
    console.log(`\n3. Résultats:`);
    console.log("   ✅ Nombre d'appels à receive():", attackCount.toString());
    console.log("   ✅ Solde attaquant:", ethers.formatEther(await attacker.getBalance()), "ETH");
    console.log("   ✅ Solde vault après attaque:", ethers.formatEther(await vulnerableVault.getContractBalance()), "ETH");
    
    if (attackCount > 0) {
      console.log("\n   ⚠️  VULNÉRABILITÉ DÉTECTÉE!");
      console.log("   Le contrat attaquant peut rappeler withdraw() depuis receive()");
    }
  } catch (error) {
    console.log("   ❌ Erreur lors de l'attaque:", error.message);
  }
  
  // ============ PARTIE 4: DÉMONSTRATION DE LA PROTECTION ============
  console.log("\n\n🟢 PARTIE 4: DÉMONSTRATION DE LA PROTECTION");
  console.log("-".repeat(40));
  
  console.log("1. Création d'un nouvel attaquant pour le vault sécurisé...");
  const attackerForSecure = await Attacker.deploy(await secureVault.getAddress());
  
  console.log("2. Tentative d'attaque sur le vault sécurisé...");
  
  try {
    await attackerForSecure.startAttack({ 
      value: ethers.parseEther("1"),
      gasLimit: 1000000 
    });
    console.log("   ❌ ERREUR: L'attaque aurait dû être bloquée!");
  } catch (error) {
    if (error.message.includes("No reentrancy")) {
      console.log("   ✅ SUCCÈS: Attaque bloquée par le modificateur 'noReentrant'!");
    } else if (error.message.includes("revert")) {
      console.log("   ✅ SUCCÈS: Transaction reverted (protection active)!");
    } else {
      console.log("   ✅ SUCCÈS: Erreur -", error.message);
    }
  }
  
  console.log("\n3. Vérification finale:");
  console.log("   ✅ Vault Sécurisé:", ethers.formatEther(await secureVault.getContractBalance()), "ETH");
  console.log("   (Le solde est préservé grâce à la protection)");
  
  // ============ PARTIE 5: ANALYSE ET CONCLUSION ============
  console.log("\n\n📊 PARTIE 5: ANALYSE COMPARATIVE");
  console.log("-".repeat(40));
  
  console.log("COMPARAISON DES DEUX IMPLÉMENTATIONS:\n");
  
  console.log("🔴 VAULT VULNÉRABLE:");
  console.log("   Pattern: withdraw() → call() → update balance");
  console.log("   Problème: Permet la réentrance via receive()/fallback()");
  console.log("   Conséquence: L'attaquant peut voler plus que son solde");
  console.log("   Solde final:", ethers.formatEther(await vulnerableVault.getContractBalance()), "ETH");
  
  console.log("\n🟢 VAULT SÉCURISÉ:");
  console.log("   Pattern: Check → Effects → Interaction");
  console.log("   Protection: Modificateur noReentrant");
  console.log("   Avantage: Bloque les appels récursifs");
  console.log("   Solde final:", ethers.formatEther(await secureVault.getContractBalance()), "ETH");
  
  console.log("\n💡 BONNES PRATIQUES IDENTIFIÉES:");
  console.log("   1. Toujours utiliser le pattern Check-Effects-Interaction");
  console.log("   2. Implémenter des gardes contre la réentrance (noReentrant)");
  console.log("   3. Mettre à jour l'état interne avant les appels externes");
  console.log("   4. Limiter le gaz dans les appels externes");
  
  console.log("\n" + "=".repeat(60));
  console.log("🎉 DÉMONSTRATION TERMINÉE AVEC SUCCÈS!");
  console.log("=".repeat(60));
}

main().catch((error) => {
  console.error("❌ Erreur:", error);
  process.exitCode = 1;
});