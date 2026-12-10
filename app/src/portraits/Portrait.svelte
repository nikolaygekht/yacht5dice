<script lang="ts">
  // Boundary: an opponent's portrait (UI.md §3) — our own flat vector art, from the sketch
  // claude/sketches/Portrait.dc.html: who, its size in pixels, round or square. 013 reuses it (D-028).
  import type { OpponentId } from '../match/lineUp';
  import { opponentName, t } from '../strings';

  let { who, size, shape = 'circle' }: { who: OpponentId; size: number; shape?: 'circle' | 'square' } = $props();

  const BACKGROUND: Record<OpponentId, string> = {
    tema: '#ffc94a',
    zina: '#b8d8c8',
    lekha: '#e8704a',
    iris: '#cdb9ea',
    fedor: '#b7c2cf',
    margo: '#f2b5a7',
    magistr: '#9fb3c8',
  };
</script>

<div
  class="portrait"
  role="img"
  aria-label={t('portrait.label', { name: opponentName(who) })}
  style:width="{size}px"
  style:height="{size}px"
  style:border-radius={shape === 'circle' ? '50%' : `${Math.round(size * 0.14)}px`}
  style:border-width="{size < 64 ? 2 : 3}px"
  style:background={BACKGROUND[who]}
>
  {#if who === 'tema'}
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">
      <path d="M14 120 C16 100 34 90 60 90 C86 90 104 100 106 120 Z" style="fill:#3B82C4; stroke:#1F2A44; stroke-width:2"></path>
      <path d="M42 93 Q60 106 78 93" style="fill:none; stroke:#1F2A44; stroke-width:2"></path>
      <path d="M53 100 L52 112 M67 100 L68 112" style="fill:none; stroke:#FFFDF8; stroke-width:2.2; stroke-linecap:round"></path>
      <rect x="52" y="74" width="16" height="18" style="fill:#F2C9A0"></rect>
      <circle cx="36" cy="58" r="5.5" style="fill:#F2C9A0; stroke:#1F2A44; stroke-width:2"></circle>
      <circle cx="84" cy="58" r="5.5" style="fill:#F2C9A0; stroke:#1F2A44; stroke-width:2"></circle>
      <ellipse cx="60" cy="56" rx="24" ry="26" style="fill:#F2C9A0; stroke:#1F2A44; stroke-width:2"></ellipse>
      <path d="M37 46 L41 55 L46 46 L50 53 L55 46 L59 52 L64 46 L68 53 L73 46 L78 55 L83 46 Z" style="fill:#7A4A2A; stroke:#1F2A44; stroke-width:1.5; stroke-linejoin:round"></path>
      <path d="M84 41 L97 46 L95 51 L83 47 Z" style="fill:#C2401F; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
      <path d="M35 47 C35 21 85 21 85 47 Z" style="fill:#E4572E; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
      <path d="M60 26 L60 46" style="fill:none; stroke:#1F2A44; stroke-width:1.2; opacity:0.45"></path>
      <circle cx="60" cy="25" r="2.6" style="fill:#1F2A44"></circle>
      <path d="M46 52 Q51 49 55 52 M65 52 Q69 49 74 52" style="fill:none; stroke:#1F2A44; stroke-width:2; stroke-linecap:round"></path>
      <circle cx="51" cy="59" r="3.3" style="fill:#1F2A44"></circle>
      <circle cx="69" cy="59" r="3.3" style="fill:#1F2A44"></circle>
      <circle cx="52.2" cy="57.8" r="1" style="fill:#FFFFFF"></circle>
      <circle cx="70.2" cy="57.8" r="1" style="fill:#FFFFFF"></circle>
      <circle cx="45" cy="65" r="1.1" style="fill:#C9875A"></circle><circle cx="48" cy="67" r="1.1" style="fill:#C9875A"></circle><circle cx="43" cy="68" r="1.1" style="fill:#C9875A"></circle>
      <circle cx="75" cy="65" r="1.1" style="fill:#C9875A"></circle><circle cx="72" cy="67" r="1.1" style="fill:#C9875A"></circle><circle cx="77" cy="68" r="1.1" style="fill:#C9875A"></circle>
      <path d="M49 68 Q60 82 71 68 Z" style="fill:#FFFDF8; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
    </svg>
  {:else if who === 'zina'}
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">
      <circle cx="60" cy="20" r="11" style="fill:#B7A595; stroke:#1F2A44; stroke-width:2"></circle>
      <ellipse cx="60" cy="50" rx="30" ry="28" style="fill:#B7A595; stroke:#1F2A44; stroke-width:2"></ellipse>
      <path d="M14 120 C16 100 34 91 60 91 C86 91 104 100 106 120 Z" style="fill:#8E5A7A; stroke:#1F2A44; stroke-width:2"></path>
      <rect x="53" y="76" width="14" height="16" style="fill:#F5D3B3"></rect>
      <path d="M47 91 L60 106 L73 91 Z" style="fill:#FFFDF8; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
      <circle cx="60" cy="112" r="2" style="fill:#F4EFE6"></circle>
      <ellipse cx="60" cy="57" rx="23" ry="25" style="fill:#F5D3B3; stroke:#1F2A44; stroke-width:2"></ellipse>
      <path d="M37 53 C38 33 82 30 84 53 C77 42 63 40 51 44 C45 46 40 49 37 53 Z" style="fill:#B7A595; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
      <path d="M80 46 L93 30" style="fill:none; stroke:#F2B632; stroke-width:4; stroke-linecap:round"></path>
      <path d="M93 30 L96 26" style="fill:none; stroke:#1F2A44; stroke-width:2; stroke-linecap:round"></path>
      <path d="M44 50 Q50 47 56 50 M64 47 Q70 43 76 47" style="fill:none; stroke:#7A6A5C; stroke-width:2; stroke-linecap:round"></path>
      <circle cx="51" cy="60" r="2.2" style="fill:#1F2A44"></circle>
      <circle cx="69" cy="60" r="2.2" style="fill:#1F2A44"></circle>
      <circle cx="51" cy="60" r="7" style="fill:#FFFFFF; fill-opacity:0.3; stroke:#1F2A44; stroke-width:2"></circle>
      <circle cx="69" cy="60" r="7" style="fill:#FFFFFF; fill-opacity:0.3; stroke:#1F2A44; stroke-width:2"></circle>
      <path d="M58 60 L62 60" style="fill:none; stroke:#1F2A44; stroke-width:2"></path>
      <path d="M44 61 Q36 80 48 90 M76 61 Q84 80 72 90" style="fill:none; stroke:#C9A227; stroke-width:1.5; stroke-dasharray:2 2"></path>
      <circle cx="45" cy="69" r="3.5" style="fill:#E8A0A0; opacity:0.5"></circle>
      <circle cx="75" cy="69" r="3.5" style="fill:#E8A0A0; opacity:0.5"></circle>
      <path d="M54 73 Q60 71 66 73" style="fill:none; stroke:#1F2A44; stroke-width:2; stroke-linecap:round"></path>
    </svg>
  {:else if who === 'lekha'}
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">
      <path d="M14 120 C16 100 34 90 60 90 C86 90 104 100 106 120 Z" style="fill:#2B2F3A; stroke:#1F2A44; stroke-width:2"></path>
      <rect x="52" y="74" width="16" height="18" style="fill:#E8B48A"></rect>
      <path d="M50 90 L60 108 L70 90 Z" style="fill:#E8B48A; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
      <path d="M52 94 Q60 104 68 94" style="fill:none; stroke:#E2B33C; stroke-width:2.5"></path>
      <path d="M48 89 L57 101 L43 99 Z M72 89 L63 101 L77 99 Z" style="fill:#F4EFE6; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
      <circle cx="37" cy="58" r="5.5" style="fill:#E8B48A; stroke:#1F2A44; stroke-width:2"></circle>
      <circle cx="83" cy="58" r="5.5" style="fill:#E8B48A; stroke:#1F2A44; stroke-width:2"></circle>
      <ellipse cx="60" cy="56" rx="23" ry="25" style="fill:#E8B48A; stroke:#1F2A44; stroke-width:2"></ellipse>
      <path d="M39 63 C41 79 51 81 60 81 C69 81 79 79 81 63 C75 72 67 74 60 74 C53 74 45 72 39 63 Z" style="fill:#1F2A44; fill-opacity:0.16"></path>
      <path d="M36 50 C34 28 56 21 70 25 C82 28 88 40 84 52 C80 40 70 36 60 37 C50 38 42 42 36 50 Z" style="fill:#3A2A20; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
      <rect x="42" y="36" width="15" height="9" rx="4" style="fill:#1F2A44"></rect>
      <rect x="63" y="36" width="15" height="9" rx="4" style="fill:#1F2A44"></rect>
      <path d="M57 39 L63 39" style="fill:none; stroke:#1F2A44; stroke-width:2"></path>
      <path d="M45 52 Q50 48 56 51 M64 53 Q69 51 75 53" style="fill:none; stroke:#3A2A20; stroke-width:2.2; stroke-linecap:round"></path>
      <circle cx="51" cy="59" r="3.2" style="fill:#1F2A44"></circle>
      <path d="M65 60 Q69 56 74 60" style="fill:none; stroke:#1F2A44; stroke-width:2.2; stroke-linecap:round"></path>
      <path d="M51 70 Q61 75 69 67" style="fill:none; stroke:#1F2A44; stroke-width:2.2; stroke-linecap:round"></path>
      <path d="M68 69 L81 64" style="fill:none; stroke:#D9B77A; stroke-width:2; stroke-linecap:round"></path>
    </svg>
  {:else if who === 'iris'}
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">
      <path d="M32 58 C30 30 50 24 60 24 C72 24 92 30 88 58 C88 80 94 96 90 106 L30 106 C26 96 32 80 32 58 Z" style="fill:#2E2340; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
      <path d="M79 40 C87 52 85 78 89 100" style="fill:none; stroke:#2BB3A8; stroke-width:5; stroke-linecap:round"></path>
      <path d="M14 120 C16 100 34 92 60 92 C86 92 104 100 106 120 Z" style="fill:#F6E7C8; stroke:#1F2A44; stroke-width:2"></path>
      <circle cx="38" cy="110" r="4" style="fill:#C8392F"></circle>
      <circle cx="50" cy="115" r="3" style="fill:#2E7D4F"></circle>
      <circle cx="79" cy="107" r="4" style="fill:#2C5BB8"></circle>
      <circle cx="90" cy="115" r="3" style="fill:#E2B33C"></circle>
      <rect x="53" y="76" width="14" height="17" style="fill:#C68B5E"></rect>
      <ellipse cx="60" cy="58" rx="22" ry="24" style="fill:#C68B5E; stroke:#1F2A44; stroke-width:2"></ellipse>
      <path d="M38 53 C40 37 56 33 66 35 C76 37 82 45 82 53 C74 45 62 43 52 47 C46 49 42 51 38 53 Z" style="fill:#2E2340; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
      <ellipse cx="55" cy="33" rx="27" ry="9" transform="rotate(-12 55 33)" style="fill:#C8392F; stroke:#1F2A44; stroke-width:2"></ellipse>
      <path d="M53 24 L54 17" style="fill:none; stroke:#1F2A44; stroke-width:3; stroke-linecap:round"></path>
      <path d="M46 61 Q51 56 56 61 M64 61 Q69 56 74 61" style="fill:none; stroke:#1F2A44; stroke-width:2.2; stroke-linecap:round"></path>
      <path d="M46 61 L44 59 M74 61 L76 59" style="fill:none; stroke:#1F2A44; stroke-width:1.6; stroke-linecap:round"></path>
      <path d="M53 71 Q60 77 67 71" style="fill:none; stroke:#1F2A44; stroke-width:2.2; stroke-linecap:round"></path>
      <path d="M70 67 Q74 64 79 67 Q75 71 70 67 Z" style="fill:#2E7D4F"></path>
      <path d="M38 68 L42 76 L34 76 Z" style="fill:#2C5BB8; stroke:#1F2A44; stroke-width:1.2; stroke-linejoin:round"></path>
    </svg>
  {:else if who === 'fedor'}
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">
      <path d="M14 120 C16 100 34 91 60 91 C86 91 104 100 106 120 Z" style="fill:#5B4A3A; stroke:#1F2A44; stroke-width:2"></path>
      <rect x="52" y="76" width="16" height="16" style="fill:#E8B48A"></rect>
      <path d="M48 91 L60 104 L72 91 Z" style="fill:#EDE6D6; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
      <path d="M60 104 L60 120" style="fill:none; stroke:#1F2A44; stroke-width:1.5"></path>
      <circle cx="37" cy="61" r="5.5" style="fill:#E8B48A; stroke:#1F2A44; stroke-width:2"></circle>
      <circle cx="83" cy="61" r="5.5" style="fill:#E8B48A; stroke:#1F2A44; stroke-width:2"></circle>
      <ellipse cx="60" cy="59" rx="23" ry="25" style="fill:#E8B48A; stroke:#1F2A44; stroke-width:2"></ellipse>
      <path d="M38 50 Q35 61 39 69 L42 67 Q40 58 42 50 Z M82 50 Q85 61 81 69 L78 67 Q80 58 78 50 Z" style="fill:#D4D4D4; stroke:#1F2A44; stroke-width:1.2"></path>
      <path d="M34 48 C34 30 50 25 62 25 C78 25 88 34 88 44 L88 48 Z" style="fill:#6E6A58; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
      <path d="M31 48 C44 42 76 42 91 48 C80 53 44 53 31 48 Z" style="fill:#5A5646; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
      <path d="M51 55 Q60 53 69 55" style="fill:none; stroke:#B7865F; stroke-width:1.4; stroke-linecap:round"></path>
      <path d="M44 59 Q50 55 56 59 M64 59 Q70 55 76 59" style="fill:none; stroke:#D4D4D4; stroke-width:4; stroke-linecap:round"></path>
      <circle cx="51" cy="63" r="2.4" style="fill:#1F2A44"></circle>
      <circle cx="69" cy="63" r="2.4" style="fill:#1F2A44"></circle>
      <path d="M60 63 Q64 70 59 72" style="fill:none; stroke:#1F2A44; stroke-width:1.8; stroke-linecap:round"></path>
      <path d="M43 78 C47 71 56 71 60 74 C64 71 73 71 77 78 C71 80 64 78 60 76 C56 78 49 80 43 78 Z" style="fill:#E6E6E6; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
    </svg>
  {:else if who === 'margo'}
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">
      <path d="M34 56 C32 32 48 25 60 25 C72 25 88 32 86 56 L88 82 L32 82 Z" style="fill:#16181F; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
      <path d="M14 120 C16 100 34 91 60 91 C86 91 104 100 106 120 Z" style="fill:#1F2A44; stroke:#1F2A44; stroke-width:2"></path>
      <rect x="53" y="74" width="14" height="18" style="fill:#F2C9A0"></rect>
      <path d="M50 91 L60 106 L70 91 Z" style="fill:#FFFDF8; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
      <path d="M46 91 L60 120 L40 104 Z M74 91 L60 120 L80 104 Z" style="fill:#33436A; stroke:#0F1626; stroke-width:1.6; stroke-linejoin:round"></path>
      <rect x="74" y="106" width="5" height="5" style="fill:#E2B33C"></rect>
      <ellipse cx="60" cy="57" rx="22" ry="24" style="fill:#F2C9A0; stroke:#1F2A44; stroke-width:2"></ellipse>
      <path d="M37 51 C36 31 84 31 83 51 Z" style="fill:#16181F; stroke:#1F2A44; stroke-width:2; stroke-linejoin:round"></path>
      <path d="M37 48 L36 80 L44 80 L42 51 Z M83 48 L84 80 L76 80 L78 51 Z" style="fill:#16181F; stroke:#1F2A44; stroke-width:1.5; stroke-linejoin:round"></path>
      <path d="M45 55 Q50 50 56 54 M65 56 L75 56" style="fill:none; stroke:#16181F; stroke-width:2.2; stroke-linecap:round"></path>
      <path d="M46 61 L56 61 M64 61 L74 61" style="fill:none; stroke:#1F2A44; stroke-width:2.4; stroke-linecap:round"></path>
      <circle cx="51" cy="62" r="2.2" style="fill:#1F2A44"></circle>
      <circle cx="69" cy="62" r="2.2" style="fill:#1F2A44"></circle>
      <path d="M53 71 Q60 75 67 69" style="fill:none; stroke:#B23A48; stroke-width:3; stroke-linecap:round"></path>
    </svg>
  {:else if who === 'magistr'}
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">
      <path d="M14 120 C16 100 34 92 60 92 C86 92 104 100 106 120 Z" style="fill:#1A1F2B; stroke:#1F2A44; stroke-width:2"></path>
      <rect x="52" y="70" width="16" height="12" style="fill:#E3C2A0"></rect>
      <rect x="45" y="77" width="30" height="19" rx="6" style="fill:#2A3142; stroke:#0F1626; stroke-width:2"></rect>
      <path d="M48 83 L72 83 M48 89 L72 89" style="fill:none; stroke:#3A4256; stroke-width:1.5"></path>
      <circle cx="37" cy="55" r="5.5" style="fill:#E3C2A0; stroke:#1F2A44; stroke-width:2"></circle>
      <circle cx="83" cy="55" r="5.5" style="fill:#E3C2A0; stroke:#1F2A44; stroke-width:2"></circle>
      <ellipse cx="60" cy="50" rx="23" ry="27" style="fill:#E3C2A0; stroke:#1F2A44; stroke-width:2"></ellipse>
      <ellipse cx="50" cy="32" rx="7" ry="4" transform="rotate(-20 50 32)" style="fill:#FFFFFF; fill-opacity:0.5"></ellipse>
      <path d="M38 44 Q37 52 39 57 M82 44 Q83 52 81 57" style="fill:none; stroke:#9AA3B0; stroke-width:3; stroke-linecap:round"></path>
      <path d="M44 47 L56 46 M64 46 L76 47" style="fill:none; stroke:#5C6576; stroke-width:2.2; stroke-linecap:round"></path>
      <path d="M47 56 L53 56 M67 56 L73 56" style="fill:none; stroke:#1F2A44; stroke-width:2.2; stroke-linecap:round"></path>
      <rect x="43" y="51" width="14" height="9" rx="2" style="fill:#DDE8F4; fill-opacity:0.45; stroke:#1F2A44; stroke-width:1.6"></rect>
      <rect x="63" y="51" width="14" height="9" rx="2" style="fill:#DDE8F4; fill-opacity:0.45; stroke:#1F2A44; stroke-width:1.6"></rect>
      <path d="M57 54 L63 54" style="fill:none; stroke:#1F2A44; stroke-width:1.6"></path>
      <path d="M65 53 L68 56 M45 53 L48 56" style="fill:none; stroke:#FFFFFF; stroke-width:1.4; stroke-linecap:round"></path>
      <path d="M55 67 L65 67" style="fill:none; stroke:#1F2A44; stroke-width:2; stroke-linecap:round"></path>
      <path d="M54 70 Q60 82 66 70 Q60 74 54 70 Z" style="fill:#7D8696; stroke:#1F2A44; stroke-width:1.6; stroke-linejoin:round"></path>
    </svg>
  {/if}
</div>

<style>
  .portrait {
    flex: none;
    overflow: hidden;
    border-style: solid;
    border-color: var(--ink);
  }

  svg {
    display: block;
  }
</style>
