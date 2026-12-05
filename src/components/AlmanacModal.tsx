import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { ANIMAL_CATALOG, EquipId, FOOD_CATALOG, FoodId, PetSpeciesId } from '../data/animals';
import { PreviewMode } from '../spec/goldenSpec';
import { EquipSticker, FoodSprite, PetSprite, StatBadges, TierDie } from './PetSprite';
import { sfx } from '../audio/sfx';

type AlmanacCategory = 'all' | 'pet' | 'sloth' | 'summon' | 'food' | 'equip';

interface AlmanacEntry {
  key: string;
  category: Exclude<AlmanacCategory, 'all'>;
  name: string;
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  atk?: number;
  hp?: number;
  tag: string;
  desc: string;
  petId?: PetSpeciesId;
  foodId?: FoodId;
  equipId?: EquipId;
}

const CATEGORY_META: Array<{ id: AlmanacCategory; label: string; prodTotal: number }> = [
  { id: 'all', label: '全部', prodTotal: 106 },
  { id: 'pet', label: '常规动物', prodTotal: 60 },
  { id: 'sloth', label: '树懒', prodTotal: 1 },
  { id: 'summon', label: '召唤物', prodTotal: 7 },
  { id: 'food', label: '食物', prodTotal: 27 },
  { id: 'equip', label: '装备', prodTotal: 11 },
];

const TIERS: ReadonlyArray<1 | 2 | 3 | 4 | 5 | 6> = [1, 2, 3, 4, 5, 6];
const SUMMON_IDS = new Set<PetSpeciesId>(['ram', 'bee', 'zombie_cricket']);

const EQUIP_SAMPLES: AlmanacEntry[] = [
  { key: 'eq-melon', category: 'equip', name: '西瓜护甲', tier: 6, tag: '装备', desc: '减免一次 20 点伤害（龟包核心防御装）。', equipId: 'melon' },
  { key: 'eq-garlic', category: 'equip', name: '大蒜护体', tier: 3, tag: '装备', desc: '每次受击伤害减免 2 点（最低降至 1）。', equipId: 'garlic' },
  { key: 'eq-honey', category: 'equip', name: '蜂蜜罐', tier: 1, tag: '装备', desc: '阵亡后在原位召唤 1 只小蜜蜂。', equipId: 'honey' },
  { key: 'eq-pepper', category: 'equip', name: '辣椒喷射', tier: 5, tag: '装备', desc: '攻击时向敌方二号位溅射 5 点伤害。', equipId: 'pepper' },
  { key: 'eq-steak', category: 'equip', name: '牛排大餐', tier: 6, tag: '装备', desc: '下一次攻击伤害额外 +20。', equipId: 'steak' },
];

function buildAlmanacEntries(): AlmanacEntry[] {
  const entries: AlmanacEntry[] = [];

  for (const a of Object.values(ANIMAL_CATALOG)) {
    const isSummon = SUMMON_IDS.has(a.id);
    entries.push({
      key: `pet-${a.id}`,
      category: isSummon ? 'summon' : 'pet',
      name: a.name,
      tier: a.tier,
      atk: a.baseAtk,
      hp: a.baseHp,
      tag: a.abilityTag,
      desc: a.abilityDesc,
      petId: a.id,
    });
  }

  // Iconic ultra-rare Turtle Pack Sloth (1/106)
  entries.push({
    key: 'sloth-special',
    category: 'sloth',
    name: '树懒',
    tier: 1,
    atk: 1,
    hp: 1,
    tag: '超稀有',
    desc: '它没有特殊技能，但它真心相信你一定能赢下这一局。',
    petId: 'sheep',
  });

  for (const f of Object.values(FOOD_CATALOG)) {
    entries.push({
      key: `food-${f.id}`,
      category: 'food',
      name: f.name,
      tier: f.tier,
      tag: `${f.cost}金币`,
      desc: f.effectDesc,
      foodId: f.id,
    });
  }

  entries.push(...EQUIP_SAMPLES);
  return entries.sort((a, b) => a.tier - b.tier);
}

const ALL_SAMPLE_ENTRIES = buildAlmanacEntries();

interface AlmanacModalProps {
  open: boolean;
  previewMode: PreviewMode;
  onClose: () => void;
}

/**
 * Steam-Original 1–6 Tier Row Almanac (PRODUCT_TARGET visual structure; UI_MOCK_ONLY representative samples).
 * Left: Clear large Tier 1–6 die row headers + compact horizontal large-icon strips (no heavy 4x3 text cards).
 * Right: Fixed Detail Inspector panel; retains all 5 categories / 106-item taxonomy semantics.
 */
export const AlmanacModal: React.FC<AlmanacModalProps> = ({ open, previewMode, onClose }) => {
  const [category, setCategory] = useState<AlmanacCategory>('all');
  const [selectedKey, setSelectedKey] = useState<string>(ALL_SAMPLE_ENTRIES[0].key);

  const filtered = useMemo(() => {
    if (category === 'all') return ALL_SAMPLE_ENTRIES;
    return ALL_SAMPLE_ENTRIES.filter((item) => item.category === category);
  }, [category]);

  const rowsByTier = useMemo(() => {
    return TIERS.map((tier) => ({
      tier,
      items: filtered.filter((item) => item.tier === tier),
    }));
  }, [filtered]);

  const selected = filtered.find((i) => i.key === selectedKey) ?? filtered[0] ?? ALL_SAMPLE_ENTRIES[0];

  if (!open) return null;

  const isNative = previewMode === 'native';
  const cardShadow = isNative
    ? 'shadow-[0_10px_0_rgba(17,17,17,0.3)]'
    : 'shadow-[0_0_0_4px_#FFFFFF,0_12px_0_rgba(17,17,17,0.3)]';

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(18, 42, 20, 0.4)' }}
      role="dialog"
      aria-modal="true"
      aria-label="乌龟包图鉴"
      data-testid="almanac-modal"
    >
      <div
        className={`sap-cream-panel animate-sap-pop flex h-[624px] w-[1000px] flex-col overflow-hidden rounded-[26px] border-[4px] border-[#111111] ${cardShadow}`}
      >
        {/* Top Comic Header */}
        <div className="flex shrink-0 items-center justify-between border-b-[3px] border-[#111111] bg-[#FF9E2C] px-5 py-2.5">
          <div className="flex items-center gap-3">
            <h2 className="sap-orange-btn-label text-2xl leading-none">乌龟包图鉴</h2>
            <span className="rounded-lg border-2 border-[#111111] bg-[#FFF8E8] px-2.5 py-0.5 text-xs font-extrabold text-[#4A2D12]">
              5 类 · 106 项（1–6 阶图标视图）
            </span>
          </div>
          <button
            type="button"
            aria-label="关闭图鉴"
            onClick={() => {
              sfx.play('click');
              onClose();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-xl border-[3px] border-[#111111] bg-[#F4F4F1] text-[#111111] hover:bg-white"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        {/* 5-Category 106-Item Taxonomy Tabs */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b-[2.5px] border-[#DFD2B8] bg-[#F5ECD7] px-4 py-2">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="图鉴分类">
            {CATEGORY_META.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={category === cat.id}
                onClick={() => {
                  sfx.play('click');
                  setCategory(cat.id);
                }}
                className={`rounded-xl border-[2.5px] border-[#111111] px-3 py-1.5 text-xs font-extrabold transition-transform active:scale-95 whitespace-nowrap ${
                  category === cat.id
                    ? 'bg-[#FF7C18] text-[#632708] shadow-[inset_0_-2.5px_0_#D45806]'
                    : 'bg-[#FFFDF7] text-[#26170B] hover:bg-white'
                }`}
              >
                {cat.label} {cat.prodTotal}
              </button>
            ))}
          </div>
          <span className="text-xs font-bold text-[#6E5434] whitespace-nowrap">
            当前展示 {filtered.length} 项代表样本
          </span>
        </div>

        {/* Main Split: Steam 1–6 Tier Horizontal Compact Big-Icon Rows (left) + Fixed Detail Inspector (right) */}
        <div className="flex min-h-0 flex-1 gap-3.5 p-3.5">
          {/* Left: 1–6 Tier Rows */}
          <div
            data-testid="almanac-tier-rows"
            className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1.5 py-0.5"
          >
            {rowsByTier.map(({ tier, items }) => (
              <div
                key={`tier-row-${tier}`}
                data-testid={`almanac-tier-row-${tier}`}
                className="flex shrink-0 items-center gap-3 rounded-2xl border-[2.5px] border-[#D9C9A8] bg-[#F7EEDB] px-3 py-2"
              >
                {/* Left Clear Large Tier Die (1–6) */}
                <div
                  className="flex w-[48px] shrink-0 items-center justify-center"
                  aria-label={`第 ${tier} 阶`}
                >
                  <TierDie tier={tier} scale={1.08} previewMode={previewMode} />
                </div>

                {/* Vertical Divider */}
                <div className="h-11 w-[2px] shrink-0 rounded-full bg-[#DFCFAE]" aria-hidden="true" />

                {/* Right Horizontal Compact Large-Icon Strip (never clips or overlaps adjacent tier rows) */}
                {items.length > 0 ? (
                  <div className="flex flex-1 flex-wrap items-center gap-2">
                    {items.map((item) => {
                      const isSelected = selected?.key === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          title={item.name}
                          aria-label={`${item.name}（第 ${item.tier} 阶）`}
                          aria-pressed={isSelected}
                          onClick={() => {
                            sfx.play('click');
                            setSelectedKey(item.key);
                          }}
                          className={`relative flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-2xl border-[3px] transition-transform active:scale-95 ${
                            isSelected
                              ? 'z-10 border-[#FF7C18] bg-[#FFE7AA] scale-[1.04] shadow-[0_2px_0_rgba(99,39,8,0.22)]'
                              : 'border-[#C9B794] bg-[#FFFBF0] hover:border-[#8C6A3E] hover:bg-white'
                          }`}
                        >
                          {item.petId && <PetSprite species={item.petId} size={46} previewMode={previewMode} />}
                          {item.foodId && <FoodSprite foodId={item.foodId} size={42} previewMode={previewMode} />}
                          {item.equipId && <EquipSticker equip={item.equipId} scale={1.3} />}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <span className="text-xs font-bold text-[#9A8463]">本分类暂无 {tier} 阶代表样本</span>
                )}
              </div>
            ))}
          </div>

          {/* Right: Fixed Detail Inspector Panel */}
          {selected && (
            <div
              data-testid="almanac-detail-panel"
              className="flex w-[278px] shrink-0 flex-col items-center justify-between rounded-2xl border-[3px] border-[#111111] bg-[#F5ECD7] p-4 text-center"
            >
              <div className="flex w-full items-center justify-between">
                <TierDie tier={selected.tier} scale={1.0} previewMode={previewMode} />
                <span className="rounded-lg border-2 border-[#111111] bg-[#FFCC4D] px-2.5 py-0.5 text-xs font-extrabold text-[#26170B]">
                  {selected.tag}
                </span>
              </div>

              <div className="my-1.5 flex h-[126px] w-[126px] items-center justify-center rounded-full border-[3px] border-[#D7C7A3] bg-[#FFF9EA]">
                {selected.petId && <PetSprite species={selected.petId} size={110} previewMode={previewMode} />}
                {selected.foodId && <FoodSprite foodId={selected.foodId} size={102} previewMode={previewMode} />}
                {selected.equipId && <EquipSticker equip={selected.equipId} scale={2.4} />}
              </div>

              <div className="w-full space-y-2.5">
                <h3 className="text-2xl font-black text-[#26170B]">{selected.name}</h3>
                {selected.atk !== undefined && selected.hp !== undefined && (
                  <div className="flex justify-center">
                    <StatBadges atk={selected.atk} hp={selected.hp} scale={0.96} previewMode={previewMode} />
                  </div>
                )}
                <div className="rounded-xl border-[2.5px] border-[#111111] bg-[#FFFDF7] p-3 text-left text-sm font-bold leading-relaxed text-[#3A2410]">
                  {selected.desc}
                </div>
              </div>

              <div className="mt-1 text-xs font-bold text-[#6E563B]">
                第 {selected.tier} 阶 · {CATEGORY_META.find((c) => c.id === selected.category)?.label ?? '图鉴'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
