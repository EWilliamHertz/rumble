// Small Entity and stage pictures shared by the setup card and the Arena room.
// Five Entities use portraits rendered from the MOBA 3D models; the other five use card-drawn icons.

export const FIGHTER_PORTRAITS = new Set(['emberwing', 'vanguard', 'seraph', 'assassin', 'stalker']);

export const FIGHTER_ICONS = {
  crown: '<path d="M12 39 L12 8" stroke="#c9922e" stroke-width="2.8" stroke-linecap="round"/><path d="M13 9 L38 12 L34 19 L38 26 L13 28 Z" fill="#fff6dc" stroke="#e9b949" stroke-width="1.4"/><circle cx="25" cy="19" r="5" fill="#e9b949"/><circle cx="25" cy="19" r="2.4" fill="#fff0c2"/><path d="M3 31 L8 21 L12 26 L15 17 L19 26 L23 21 L23 31 Z" fill="#ffd76a" stroke="#6b4816" stroke-width="1.2" stroke-linejoin="round"/><rect x="4" y="29" width="19" height="3.4" rx="1.5" fill="#b8791f" stroke="#6b4816" stroke-width="1"/><path d="M13.5 31.5 L15.5 34 L13.5 36.5 L11.5 34 Z" fill="#8fe6ff"/>',
  sprite: '<path d="M19 24 C9 19 5 11 7 5 C13 7 17 13 20 18 Z" fill="#8fe9ff" opacity="0.8" stroke="#d8faff" stroke-width="1"/><path d="M22 24 C30 18 34 12 34 6 C28 8 24 13 22 18 Z" fill="#8fe9ff" opacity="0.8" stroke="#d8faff" stroke-width="1"/><path d="M6 29 C10 26 13 27 15 29 M38 29 C34 26 31 27 29 29" stroke="#6de6ff" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cx="21" cy="22" r="9.5" fill="#c8f6ff" stroke="#3fa9ff" stroke-width="1.4"/><circle cx="17.5" cy="22" r="2.1" fill="#164f9e"/><circle cx="24.5" cy="22" r="2.1" fill="#164f9e"/><circle cx="18.2" cy="21.2" r="0.7" fill="#ffffff"/><circle cx="25.2" cy="21.2" r="0.7" fill="#ffffff"/><path d="M19 27 Q21 29 23 27" stroke="#1d62c8" stroke-width="1.2" fill="none" stroke-linecap="round"/>',
  prism: '<path d="M4 26 L14 8 L21 22 L27 6 L36 24 L25 20 L21 30 L15 22 Z" fill="#6de6ff" opacity="0.9" stroke="#1d62c8" stroke-width="1.2" stroke-linejoin="round"/><path d="M7 33 C12 27 23 27 30 32 L38 32 L33 36 L38 40 L27 39 C20 43 12 41 7 36 Z" fill="#3fa9ff" stroke="#1d62c8" stroke-width="1.3"/><circle cx="31" cy="33" r="1.6" fill="#0c2a5e"/><path d="M18 13 L27 12 L28 21 L19 22 Z" fill="#e9b949" stroke="#7a5518" stroke-width="1.3" transform="rotate(6 23 17)"/><path d="M19 13 L24 18 L28 13" stroke="#8a4a2e" stroke-width="1.3" fill="none"/>',
  stag: '<path d="M23 28 L21 18 L9 10 M21 18 L22 5 M21 18 L33 8 L38 4 M9 10 L3 9 M22 5 L18 2 M33 8 L34 3 M33 8 L40 11" stroke="#8a6a4a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M11 30 C15 25 26 24 33 29 L37 32 L32 34 L28 38 L16 38 L11 35 Z" fill="#3b2a22" stroke="#8a6a4a" stroke-width="1.3"/><circle cx="28" cy="31" r="2" fill="#8ff2ff"/><circle cx="28" cy="31" r="0.8" fill="#ffffff"/><circle cx="36" cy="32" r="1.4" fill="#17100d"/><path d="M8 11 C5 8 5 6 7 4 C9 6 10 8 9 11 Z M37 4 C38 1 41 0 42 1 C41 4 39 5 37 4 Z" fill="#ffd76a"/>',
  granith: '<path d="M7 25 C7 15 15 11 23 12 C32 13 37 19 36 28 C35 36 27 40 19 39 C11 38 6 33 7 25 Z" fill="#6f766f" stroke="#2e322f" stroke-width="1.5"/><path d="M9 21 C13 13 23 10 31 14 C26 16 17 17 12 23 Z" fill="#6fa84a"/><path d="M13 31 C15 27 18 25 22 25 C26 25 30 28 31 32 C27 31 24 30 22 30 C19 30 16 31 13 31 Z" fill="#5f9440"/><rect x="14" y="23" width="5.5" height="3.4" rx="1" fill="#ffd76a"/><rect x="24.5" y="23" width="5.5" height="3.4" rx="1" fill="#ffd76a"/><path d="M16 34 L21 32 L27 34" stroke="#2e322f" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
};

export const STAGE_ICONS = {
  nexus: '<circle cx="22" cy="22" r="17" fill="none" stroke="#e9b949" stroke-width="2.2" stroke-dasharray="5 4"/><path d="M22 6 L33 20 L27 35 L22 39 L17 35 L11 20 Z" fill="#4fb7ff" stroke="#bfe9ff" stroke-width="1.4"/><path d="M22 6 L14 20 L22 25 Z" fill="#d6f3ff" opacity="0.8"/>',
  forge: '<path d="M8 31 L36 31 L33 38 L11 38 Z" fill="#6b6f7c" stroke="#2b2e38" stroke-width="1.4"/><rect x="17" y="38" width="10" height="4" rx="1.5" fill="#4a4e5a"/><path d="M22 29 C15 24 17 15 21 9 C22 15 27 16 26 10 C33 16 32 26 22 31 Z" fill="#ff9a3c" stroke="#ffd76a" stroke-width="1.4"/>'
};

export function fighterIconHtml(id) {
  if (FIGHTER_PORTRAITS.has(id)) return `<img src="./assets/portraits/${id}.webp" alt="">`;
  return `<svg viewBox="0 0 44 44">${FIGHTER_ICONS[id] || ''}</svg>`;
}

export function stageIconHtml(id) {
  return `<svg viewBox="0 0 44 44">${STAGE_ICONS[id] || ''}</svg>`;
}

