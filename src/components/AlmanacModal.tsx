import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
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
const PAGE_SIZE = 12;

interface AlmanacModalProps {
  open: boolean;
  previewMode: PreviewMode;
  onClose: () => void;
}

export const AlmanacModal: React.FC<AlmanacModalProps> = ({ open, previewMode, onClose }) => {
  const [category, setCategory] = useState<AlmanacCategory>('all');
  const [tierFilter, setTierFilter] = useState<0 | 1 | 2 | 3 | 4 | 5 | 6>(0);
  const [pageIdx, setPageIdx] = useState(0);
  const [selectedKey, setSelectedKey] = useState<string>(ALL_SAMPLE_ENTRIES[0].key);

  const filtered = useMemo(() => {
    return ALL_SAMPLE_ENTRIES.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (tierFilter !== 0 && item.tier !== tierFilter) return false;
      return true;
    });
  }, [category, tierFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(pageIdx, totalPages - 1);
  const pageItems = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
  const selected = filtered.find((i) => i.key === selectedKey) ?? pageItems[0] ?? ALL_SAMPLE_ENTRIES[0];

  if (!open) return null;

  const isNative = previewMode === 'native';
  const cardShadow = isNative
    ? 'shadow-[0_10px_0_rgba(17,17,17,0.3)]'
    : 'shadow-[0_0_0_4px_#FFFFFF,0_12px_0_rgba(17,17,17,0.3)]';

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(18, 42, 20, 0.44)' }}
      role="dialog"
      aria-modal="true"
      aria-label="乌龟包图鉴"
    >
      <div
        className={`sap-cream-panel animate-sap-pop flex h-[612px] w-[960px] flex-col overflow-hidden rounded-[26px] border-[4px] border-[#111111] ${cardShadow}`}
      >
        {/* Top Comic Header */}
        <div className="flex shrink-0 items-center justify-between border-b-[3px] border-[#111111] bg-[#FF9E2C] px-5 py-2.5">
          <div className="flex items-baseline gap-3">
            <h2 className="sap-stroke-md text-white text-2xl font-black">乌龟包图鉴</h2>
            <span className="rounded-lg border-2 border-[#111111] bg-[#FFF8E8] px-2.5 py-0.5 text-xs font-black text-[#4A2D12]">
              龟包全览 · 106 项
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

        {/* Category Tabs (106-item Taxonomy) + Tier 1-6 Dice Filter */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-[2.5px] border-[#DFD2B8] bg-[#F5ECD7] px-4 py-2">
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
                  setPageIdx(0);
                }}
                className={`rounded-xl border-[2.5px] border-[#111111] px-2.5 py-1 text-xs font-black transition-transform active:scale-95 whitespace-nowrap ${
                  category === cat.id
                    ? 'bg-[#FF7C18] text-white'
                    : 'bg-[#FFFDF7] text-[#26170B] hover:bg-white'
                }`}
              >
                {cat.label} {cat.prodTotal}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1" role="group" aria-label="阶位筛选">
            <button
              type="button"
              onClick={() => {
                sfx.play('click');
                setTierFilter(0);
                setPageIdx(0);
              }}
              className={`rounded-lg border-[2.5px] border-[#111111] px-2 py-1 text-xs font-black ${
                tierFilter === 0 ? 'bg-[#4AA828] text-white' : 'bg-[#FFFDF7] text-[#26170B]'
              }`}
            >
              全阶
            </button>
            {([1, 2, 3, 4, 5, 6] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => {
                  sfx.play('click');
                  setTierFilter(tier);
                  setPageIdx(0);
                }}
                aria-label={`筛选 ${tier} 阶`}
                className={`rounded-lg border-[2px] p-0.5 transition-transform active:scale-95 ${
                  tierFilter === tier
                    ? 'border-[#FF7C18] bg-[#FFE19C] scale-105'
                    : 'border-transparent hover:bg-[#EAE0C8]'
                }`}
              >
                <TierDie tier={tier} scale={0.68} previewMode={previewMode} />
              </button>
            ))}
          </div>
        </div>

        {/* Main Split: Compact Icon Grid (left) + Detail Inspector (right) */}
        <div className="flex min-h-0 flex-1 gap-4 p-3.5">
          {/* Left Compact Grid + Pagination */}
          <div className="flex min-h-0 flex-1 flex-col justify-between">
            <div className="grid grid-cols-4 gap-2">
              {pageItems.map((item) => {
                const isSelected = selected?.key === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      sfx.play('click');
                      setSelectedKey(item.key);
                    }}
                    className={`relative flex flex-col items-center justify-between rounded-2xl border-[3px] px-2 py-1.5 transition-transform active:scale-95 ${
                      isSelected
                        ? 'border-[#FF7C18] bg-[#FFE9B8] -translate-y-0.5'
                        : 'border-[#111111] bg-[#F5ECD7] hover:bg-[#FAF3E2]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <TierDie tier={item.tier} scale={0.6} previewMode={previewMode} />
                      <span className="truncate text-xs font-black text-[#26170B]">{item.name}</span>
                    </div>
                    <div className="my-0.5 flex h-[48px] items-center justify-center">
                      {item.petId && <PetSprite species={item.petId} size={48} previewMode={previewMode} />}
                      {item.foodId && <FoodSprite foodId={item.foodId} size={44} previewMode={previewMode} />}
                      {item.equipId && <EquipSticker equip={item.equipId} scale={1.25} />}
                    </div>
                    <div className="flex h-[26px] items-center justify-center">
                      {item.atk !== undefined && item.hp !== undefined ? (
                        <StatBadges atk={item.atk} hp={item.hp} scale={0.6} previewMode={previewMode} />
                      ) : (
                        <span className="rounded-md bg-[#E5D6B7] px-2 py-0.5 text-[11px] font-black text-[#4A2D12]">
                          {item.tag}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Pagination Footer */}
            <div className="mt-2 flex shrink-0 items-center justify-between border-t-2 border-[#E3D7BF] pt-2">
              <span className="text-xs font-bold text-[#5C452D]">
                当前收录展示 {filtered.length} 项 · 龟包共 106 项
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage === 0}
                  onClick={() => {
                    sfx.play('click');
                    setPageIdx((p) => Math.max(0, p - 1));
                  }}
                  aria-label="上一页"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border-[2.5px] border-[#111111] bg-[#F4F4F1] text-[#111111] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4 stroke-[3]" />
                </button>
                <span className="min-w-[54px] text-center text-xs font-black tabular-nums text-[#26170B]">
                  {safePage + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => {
                    sfx.play('click');
                    setPageIdx((p) => Math.min(totalPages - 1, p + 1));
                  }}
                  aria-label="下一页"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border-[2.5px] border-[#111111] bg-[#F4F4F1] text-[#111111] disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4 stroke-[3]" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Detail Inspector Card */}
          {selected && (
            <div className="flex w-[270px] shrink-0 flex-col items-center justify-between rounded-2xl border-[3px] border-[#111111] bg-[#F5ECD7] p-4 text-center">
              <div className="flex w-full items-center justify-between">
                <TierDie tier={selected.tier} scale={0.95} previewMode={previewMode} />
                <span className="rounded-lg border-2 border-[#111111] bg-[#FFCC4D] px-2.5 py-0.5 text-xs font-black text-[#26170B]">
                  {selected.tag}
                </span>
              </div>

              <div className="my-1.5 flex h-[122px] w-[122px] items-center justify-center rounded-full border-[3px] border-[#D7C7A3] bg-[#FFF9EA]">
                {selected.petId && <PetSprite species={selected.petId} size={108} previewMode={previewMode} />}
                {selected.foodId && <FoodSprite foodId={selected.foodId} size={100} previewMode={previewMode} />}
                {selected.equipId && <EquipSticker equip={selected.equipId} scale={2.35} />}
              </div>

              <div className="space-y-2 w-full">
                <h3 className="text-2xl font-black text-[#26170B]">{selected.name}</h3>
                {selected.atk !== undefined && selected.hp !== undefined && (
                  <div className="flex justify-center">
                    <StatBadges atk={selected.atk} hp={selected.hp} scale={0.95} previewMode={previewMode} />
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
