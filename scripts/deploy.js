const hre = require("hardhat");

async function main() {
  console.log("=".repeat(60));
  console.log("🚀 DÉPLOIEMENT SUR LOCALHOST (nœud persistant)");
  console.log("=".repeat(60) + "\n");
  
  const [deployer] = await hre.ethers.getSigners();
  console.log(`👤 Déployeur: ${deployer.address}`);
  console.log(`💰 Balance: ${hre.ethers.formatEther(await hre.ethers.provider.getBalance(deployer.address)).substring(0, 10)} ETH\n`);
  
  // 1. Vault Vulnérable
  console.log("1. Déploiement du Vault Vulnérable...");
  const VaultVulnerable = await hre.ethers.getContractFactory("VaultVulnerable");
  const vaultVulnerable = await VaultVulnerable.deploy();
  await vaultVulnerable.waitForDeployment();
  const vaultVulnAddress = await vaultVulnerable.getAddress();
  console.log(`   ✅ Adresse: ${vaultVulnAddress}`);
  
  // 2. Vault Sécurisé
  console.log("\n2. Déploiement du Vault Sécurisé...");
  const VaultSecure = await hre.ethers.getContractFactory("VaultSecure");
  const vaultSecure = await VaultSecure.deploy();
  await vaultSecure.waitForDeployment();
  const vaultSecureAddress = await vaultSecure.getAddress();
  console.log(`   ✅ Adresse: ${vaultSecureAddress}`);
  
  // 3. Attaquant
  console.log("\n3. Déploiement du Contrat Attaquant...");
  const Attacker = await hre.ethers.getContractFactory("Attacker");
  const attacker = await Attacker.deploy(vaultVulnAddress);
  await attacker.waitForDeployment();
  const attackerAddress = await attacker.getAddress();
  console.log(`   ✅ Adresse: ${attackerAddress}`);
  
  // 4. Initialisation
  console.log("\n4. Initialisation avec des fonds...");
  console.log("   ⏳ Dépôt de 3 ETH dans chaque vault...");
  
  await vaultVulnerable.deposit({ value: hre.ethers.parseEther("3") });
  await vaultSecure.deposit({ value: hre.ethers.parseEther("3") });
  
  console.log("   ✅ Fonds déposés !");
  
  // 5. Résumé
  console.log("\n" + "=".repeat(60));
  console.log("📋 RÉSUMÉ DU DÉPLOIEMENT");
  console.log("=".repeat(60));
  console.log(`
🔴 VAULT VULNÉRABLE (non protégé) :
   Adresse : ${vaultVulnAddress}
   Solde   : 3.0 ETH
   Statut  : ⚠️  VULNÉRABLE à la réentrance

🟢 VAULT SÉCURISÉ (protégé) :
   Adresse : ${vaultSecureAddress}
   Solde   : 3.0 ETH
   Statut  : ✅ PROTÉGÉ par noReentrant

🎯 CONTRAT ATTAQUANT :
   Adresse : ${attackerAddress}
   Cible   : ${vaultVulnAddress}
   Objectif : Exploiter la réentrance
  `);
  
  console.log("\n" + "=".repeat(60));
  console.log("💡 COPIEZ CES ADRESSES POUR L'INTERFACE INTERACTIVE");
  console.log("=".repeat(60));
  
  // Générer un fichier avec les adresses
  const addresses = {
    vaultVulnerable: vaultVulnAddress,
    vaultSecure: vaultSecureAddress,
    attacker: attackerAddress,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    network: "localhost:8545"
  };
  
  require("fs").writeFileSync(
    "deployed-addresses.json",
    JSON.stringify(addresses, null, 2)
  );
  
  console.log("\n📄 Les adresses ont été sauvegardées dans 'deployed-addresses.json'");
  console.log("\n✅ DÉPLOIEMENT TERMINÉ !");
  console.log("\n➡️  Maintenant, lancez 'node scripts/interact.js' dans un autre terminal");
}

main().catch((error) => {
  console.error("❌ Erreur :", error);
  process.exit(1);
});