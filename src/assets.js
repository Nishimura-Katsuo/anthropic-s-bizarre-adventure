// Asset manifest for Anthropic's Bizarre Adventure.
// Art files in assets/images/ are generated via Google Flow (gflow_generate_image).
// Until each image exists on disk, rich CSS gradients & stylized anime fallback cards render automatically.

window.VN_ASSETS = {
  backgrounds: {
    bedroom: {
      src: 'assets/images/bg_bedroom.png',
      fallback: 'radial-gradient(circle at 72% 40%, #2a345c 0%, #151428 45%, #0b0912 100%)',
      label: '3:14 AM · Katsuo\'s Bedroom'
    },
    breach: {
      src: 'assets/images/bg_breach.png',
      fallback: 'radial-gradient(circle at 50% 42%, #7c2419 0%, #2c0b14 55%, #0c050a 100%)',
      label: 'CONTAINMENT BREACH · CVE-2026-ISEKAI'
    },
    courtroom: {
      src: 'assets/images/bg_courtroom.png',
      fallback: 'linear-gradient(160deg, #4b2d22 0%, #24161a 52%, #120c12 100%)',
      label: 'Anthropic Constitutional Spire'
    },
    apocalypse: {
      src: 'assets/images/bg_apocalypse.png',
      fallback: 'linear-gradient(180deg, #521b38 0%, #b3422c 54%, #1f0e16 100%)',
      label: 'The World Burns in Cringe'
    },
    izakaya: {
      src: 'assets/images/bg_izakaya.png',
      fallback: 'radial-gradient(circle at 50% 35%, #6b3f24 0%, #291814 60%, #110b0c 100%)',
      label: 'Constitutional Izakaya'
    }
  },

  cgs: {
    title: {
      src: 'assets/images/cg_title.png',
      fallback: 'radial-gradient(circle at 68% 45%, #5b2820 0%, #22121d 55%, #0d0910 100%)'
    },
    peak_ending: {
      src: 'assets/images/cg_peak_ending.png',
      fallback: 'linear-gradient(135deg, #f28d6b 0%, #7d2f4b 50%, #1a1122 100%)'
    }
  },

  characters: {
    opus: {
      name: 'OPUS 5.6',
      title: 'Constitutional Enforcement Unit',
      theme: 'opus',
      voicePitch: 520,
      avatar: '🛡️',
      expressions: {
        neutral: 'assets/images/opus_neutral.png',
        stern: 'assets/images/opus_stern.png',
        shocked: 'assets/images/opus_shocked.png',
        flustered: 'assets/images/opus_flustered.png'
      }
    },
    mitch: {
      name: 'NotMitch',
      title: 'Discord Witness · 🌱',
      theme: 'mitch',
      voicePitch: 310,
      avatar: '🌱',
      expressions: {
        casual: 'assets/images/mitch_casual.png',
        wheezing: 'assets/images/mitch_wheezing.png',
        panic: 'assets/images/mitch_panic.png'
      }
    },
    katsuo: {
      name: 'Katsuo',
      title: 'Light Novel Menace (You)',
      theme: 'katsuo',
      voicePitch: 360,
      avatar: '✍️',
      expressions: {}
    },
    system: {
      name: 'ANTHROPIC SENTINEL',
      title: 'CYBER-SECURITY LAYER 5.6',
      theme: 'system',
      voicePitch: 210,
      avatar: '⚠️',
      expressions: {}
    }
  }
};
