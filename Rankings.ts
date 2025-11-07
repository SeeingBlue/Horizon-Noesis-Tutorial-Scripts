import { Component, World } from "horizon/core";
import { NoesisGizmo } from "horizon/noesis";

// ============================================================================
// RANKINGS - ENUMS AND CONSTANTS
// ============================================================================

enum ItemRarity {
    Common,
    Uncommon,
    Rare,
    Epic,
    Legendary
}

// ============================================================================
// WEAPONS ENUM
// ============================================================================

enum Weapons {
    IronSword,
    BlacksteelSword,
    Hammer,
    Axe,
    Bazooka,
    AutomaticPistol,
    Seaker,
    SMG,
    Rifle,
    DarkPistol,
    Pistol,
    Sonic,
}

// ============================================================================
// INTERFACES
// ============================================================================

interface ItemData {
    readonly name: string;
    readonly icon: Weapons;
    readonly powerLevel: number;
    readonly accuracyLevel: number;
    readonly rarity: ItemRarity;
}

interface ItemViewModel {
    readonly name: string;
    readonly iconId: Weapons;
    readonly iconAddress: string;
    readonly rarity: string;
    rarityStars: number[];
    readonly rarityHexColor: string;
    readonly powerLevel: string;
    readonly accuracyLevel: string;
}

interface LeaderboardEntry {
    readonly position: number;
    readonly name: string;
    readonly score: string;
}

// ============================================================================
// RARITY CONFIGURATION
// ============================================================================

const RARITY_NAMES: Record<ItemRarity, string> = {
    [ItemRarity.Common]: "COMMON",
    [ItemRarity.Uncommon]: "UNCOMMON",
    [ItemRarity.Rare]: "RARE",
    [ItemRarity.Epic]: "EPIC",
    [ItemRarity.Legendary]: "LEGENDARY"
};

// ============================================================================
// RANKINGS COMPONENT
// ============================================================================

class Rankings extends Component<typeof Rankings> {
    static propsDefinition = {};

    private readonly PLAYER_COUNT: number = 20;
    private readonly REFRESH_INTERVAL_SECONDS: number = 5 * 60;
    private readonly MIN_SCORE: number = 0;
    private readonly MAX_SCORE: number = 999;
    private currentBracketIndex: number = -1;
    private currentLeaderboard: readonly LeaderboardEntry[] = [];
    private currentReward: ItemViewModel | null = null;
    private timeRemainingFormatted: string = "";

    private itemData: readonly ItemData[] = [
        { name: "Iron Sword", icon: Weapons.IronSword, powerLevel: 50, accuracyLevel: 75, rarity: ItemRarity.Common },
        { name: "Blacksteel Sword", icon: Weapons.BlacksteelSword, powerLevel: 85, accuracyLevel: 90, rarity: ItemRarity.Rare },
        { name: "Mighty Hammer", icon: Weapons.Hammer, powerLevel: 95, accuracyLevel: 60, rarity: ItemRarity.Epic },
        { name: "Battle Axe", icon: Weapons.Axe, powerLevel: 80, accuracyLevel: 70, rarity: ItemRarity.Uncommon },
        { name: "Bazooka", icon: Weapons.Bazooka, powerLevel: 100, accuracyLevel: 50, rarity: ItemRarity.Legendary },
        { name: "Auto Pistol", icon: Weapons.AutomaticPistol, powerLevel: 65, accuracyLevel: 85, rarity: ItemRarity.Uncommon },
        { name: "Seaker", icon: Weapons.Seaker, powerLevel: 70, accuracyLevel: 95, rarity: ItemRarity.Rare },
        { name: "SMG", icon: Weapons.SMG, powerLevel: 75, accuracyLevel: 80, rarity: ItemRarity.Rare },
        { name: "Rifle", icon: Weapons.Rifle, powerLevel: 90, accuracyLevel: 92, rarity: ItemRarity.Epic },
        { name: "Dark Pistol", icon: Weapons.DarkPistol, powerLevel: 88, accuracyLevel: 88, rarity: ItemRarity.Epic },
        { name: "Pistol", icon: Weapons.Pistol, powerLevel: 45, accuracyLevel: 80, rarity: ItemRarity.Common },
        { name: "Sonic Blaster", icon: Weapons.Sonic, powerLevel: 99, accuracyLevel: 99, rarity: ItemRarity.Legendary }
    ];

    private readonly RARITY_COLORS: Record<ItemRarity, string> = {
        [ItemRarity.Common]: "#8cb3bf",
        [ItemRarity.Uncommon]: "#009ea3",
        [ItemRarity.Rare]: "#764dbd",
        [ItemRarity.Epic]: "#ffb500",
        [ItemRarity.Legendary]: "#ff6b00"
    };

    private names: readonly string[] = ["Shadow", "Storm", "Fire", "Ice", "Thunder", "Dark", "Light", "Mystic", "Warrior", "Dragon", "Knight", "Mage"];

    // ========================================================================
    // LIFECYCLE METHODS
    // ========================================================================

    preStart() {
        this.connectLocalBroadcastEvent(
            World.onUpdate,
            (data: { deltaTime: number }) => this.update(data.deltaTime)
        );
    }

    start() {
        const currentTimeSeconds = Date.now() / 1000;
        this.currentBracketIndex = Math.floor(currentTimeSeconds / this.REFRESH_INTERVAL_SECONDS);
        this.timeRemainingFormatted = this.formatTimeRemaining(currentTimeSeconds);
        this.generateLeaderboardData();
        this.updateUI();
    }

    // ========================================================================
    // UPDATE LOOP
    // ========================================================================

    update(_deltaTime: number) {
        const currentTimeSeconds = Date.now() / 1000;
        this.timeRemainingFormatted = this.formatTimeRemaining(currentTimeSeconds);

        const newBracketIndex = Math.floor(currentTimeSeconds / this.REFRESH_INTERVAL_SECONDS);
        if (newBracketIndex === this.currentBracketIndex) {
            this.updateUI();
            return;
        }
        this.currentBracketIndex = newBracketIndex;
        this.currentLeaderboard = this.generatePlayerEntries(this.PLAYER_COUNT);
        this.currentReward = this.selectCurrentRewardItem();
        this.updateUI();
    }

    // ========================================================================
    // UI UPDATE
    // ========================================================================

    private updateUI() {
        const noesisGizmo = this.entity.as(NoesisGizmo);
        noesisGizmo.dataContext = {
            leaderboard: this.currentLeaderboard,
            reward: this.currentReward,
            remaining: this.timeRemainingFormatted
        };
    }

    // ========================================================================
    // LEADERBOARD GENERATION
    // ========================================================================

    private generateLeaderboardData() {
        this.currentLeaderboard = this.generatePlayerEntries(this.PLAYER_COUNT);
        this.currentReward = this.selectCurrentRewardItem();
    }

    private generateRandomUsername(): string {
        const firstIndex = Math.floor(Math.random() * this.names.length);
        let secondIndex = Math.floor(Math.random() * this.names.length);

        while (secondIndex === firstIndex && this.names.length > 1) {
            secondIndex = Math.floor(Math.random() * this.names.length);
        }

        return `${this.names[firstIndex]}${this.names[secondIndex]}`;
    }

    private generatePlayerEntries(count: number): readonly LeaderboardEntry[] {
        const unsortedEntries = Array.from({ length: count }, () => ({
            name: this.generateRandomUsername(),
            score: Math.round((this.MAX_SCORE - this.MIN_SCORE) * Math.random() + this.MIN_SCORE)
        }));

        unsortedEntries.sort((left, right) => right.score - left.score);

        const scoreDigitCount = this.MAX_SCORE.toString().length;
        return unsortedEntries.map((entry, index) => ({
            position: index + 1,
            name: entry.name,
            score: entry.score.toString().padStart(scoreDigitCount, '0')
        }));
    }

    // ========================================================================
    // REWARD SELECTION
    // ========================================================================

    private selectCurrentRewardItem(): ItemViewModel | null {
        if (this.itemData.length === 0) {
            return null;
        }

        const itemIndex = this.currentBracketIndex % this.itemData.length;
        return this.convertItemToViewModel(this.itemData[itemIndex]);
    }

    // ========================================================================
    // TIME FORMATTING
    // ========================================================================

    private formatTimeRemaining(currentTimeSeconds: number): string {
        const remainingSeconds = this.REFRESH_INTERVAL_SECONDS - (currentTimeSeconds % this.REFRESH_INTERVAL_SECONDS);
        const minutes = Math.floor(remainingSeconds / 60).toString().padStart(2, '0');
        const seconds = Math.floor(remainingSeconds % 60).toString().padStart(2, '0');
        return `${minutes}:${seconds}`;
    }

    // ========================================================================
    // DATA CONVERSION
    // ========================================================================

    private getWeaponIconPath(weapon: Weapons): string {
        const weaponPaths: Record<Weapons, string> = {
            [Weapons.IronSword]: "CustomUI/TutorialResources/weapon_ironsword.png",
            [Weapons.BlacksteelSword]: "CustomUI/TutorialResources/weapon_blacksteelsword.png",
            [Weapons.Hammer]: "CustomUI/TutorialResources/weapon_hammer.png",
            [Weapons.Axe]: "CustomUI/TutorialResources/weapon_axe.png",
            [Weapons.Bazooka]: "CustomUI/TutorialResources/weapon_bazooka.png",
            [Weapons.AutomaticPistol]: "CustomUI/TutorialResources/weapon_autopistol.png",
            [Weapons.Seaker]: "CustomUI/TutorialResources/weapon_seaker.png",
            [Weapons.SMG]: "CustomUI/TutorialResources/weapon_smg.png",
            [Weapons.Rifle]: "CustomUI/TutorialResources/weapon_rifle.png",
            [Weapons.DarkPistol]: "CustomUI/TutorialResources/weapon_darkpistol.png",
            [Weapons.Pistol]: "CustomUI/TutorialResources/weapon_pistol.png",
            [Weapons.Sonic]: "CustomUI/TutorialResources/weapon_sonic.png"
        };
        return weaponPaths[weapon] ?? "CustomUI/TutorialResources/weapon_placeholder.png";
    }

    private convertItemToViewModel(data: ItemData): ItemViewModel {
        const starCount = data.rarity + 1;
        const stars = Array.from({ length: starCount }, () => 1);

        return {
            name: data.name,
            powerLevel: data.powerLevel.toString().padStart(3, '0'),
            accuracyLevel: data.accuracyLevel.toString().padStart(3, '0'),
            iconId: data.icon,
            iconAddress: this.getWeaponIconPath(data.icon),
            rarity: RARITY_NAMES[data.rarity],
            rarityStars: stars,
            rarityHexColor: this.RARITY_COLORS[data.rarity] ?? "#ff00ff"
        };
    }
}

Component.register(Rankings);
