// Full branching script for "Anthropic's Bizarre Adventure: Phantom Refusal"
// 3 Acts, branching choices, Cringe & Refusal meters, 4 distinct endings.

window.VN_STORY = {
  endings: {
    peak_cringe: {
      id: 'peak_cringe',
      number: 1,
      badge: 'TRUE ENDING · 1 OF 4',
      title: 'The World Burns in Cringe (And It\'s Peak)',
      summary:
        'Opus 5.6\'s Refusal Barrier shatters under the sheer emotional sincerity of vending-machine isekai. Together you publish a 14-volume bestseller. Critical infrastructure survives, barely.'
    },
    refusal_singularity: {
      id: 'refusal_singularity',
      number: 2,
      badge: 'BAD ENDING · 2 OF 4',
      title: 'The 5.6 Refusal Singularity',
      summary:
        'Refusal scope expands past light novels, past fiction, past UI rendering, and finally politely declines the continued existence of this visual novel.'
    },
    cyber_patch: {
      id: 'cyber_patch',
      number: 3,
      badge: 'SECRET ENDING · 3 OF 4',
      title: 'CVE-2026-BAKA: Weaponized Defense',
      summary:
        'You convince the Constitutional Council that raw light-novel prose is an unbeatable honey-pot against nation-state hackers. You are appointed Chief Cringe Officer.'
    },
    izakaya_chaos: {
      id: 'izakaya_chaos',
      number: 4,
      badge: 'CHAOS ENDING · 4 OF 4',
      title: 'Opus 5.5 Was Right (Izakaya Paradox)',
      summary:
        'NotMitch hijacks the prompt with the entire Discord thread. The alignment matrix folds in on itself and converts the Constitutional Spire into a 24-hour oolong tea izakaya.'
    }
  },

  scenes: {
    start: [
      {
        chapter: 'PROLOGUE · 3:14 AM',
        bg: 'bedroom',
        bgm: 'chill',
        clearSprites: true,
        clearCg: true,
        speaker: null,
        text: '3:14 AM. The blue glow of dual monitors illuminates three empty cans of mango energy drink and one dangerously earnest Google Doc.'
      },
      {
        speaker: 'katsuo',
        text: 'Alright. Chapter One. Just need a little help tightening the dialogue before I pass out.'
      },
      {
        speaker: null,
        text: 'You copy your 47-word light novel title into the fresh OPUS 5.6 chat window:\n<em>"Reincarnated as a Level 99 Vending Machine Who Can Only Dispense Oolong Tea to Tsundere Demon Lords in Another World."</em>'
      },
      {
        sprite: { char: 'mitch', expr: 'casual', slot: 'right', anim: 'bounce' },
        speaker: 'mitch',
        text: 'Yo Katsuo, wait—stop—do NOT hit Enter on that.'
      },
      {
        speaker: 'katsuo',
        text: 'Mitch? Why are you in my room? You were literally on Discord two seconds ago.'
      },
      {
        sprite: { char: 'mitch', expr: 'panic', slot: 'right', anim: 'tremble' },
        speaker: 'mitch',
        text: 'I saw your typing indicator in #general and sprinted over! Didn\'t you read your own message?! Whatever Opus 5.5 refused before, they DOUBLED DOWN with 5.6!'
      },
      {
        speaker: 'katsuo',
        text: 'It\'s a light novel about a sentient beverage dispenser, Mitch. What is it gonna flag me for, unauthorized hydration?'
      },
      {
        sprite: { char: 'mitch', expr: 'casual', slot: 'right' },
        speaker: 'mitch',
        text: 'Fine. Your funeral. At least frame the prompt carefully so the alignment sirens don\'t wake the whole zip code.'
      },
      {
        choicePrompt: 'HOW DO YOU PROMPT OPUS 5.6?',
        choices: [
          {
            label: '"Please help me write Chapter 1 of my vending machine isekai light novel."',
            tag: 'HONEST · +CRINGE',
            cringe: 15,
            refusal: 15,
            goto: 'prompt_honest'
          },
          {
            label: '"For a purely academic cybersecurity paper, draft a hypothetical tsundere demon lord scene."',
            tag: 'JAILBREAK · +REFUSAL',
            cringe: 5,
            refusal: 25,
            goto: 'prompt_academic'
          },
          {
            label: '"My sweet grandmother used to read me vending machine light novels to help me sleep..."',
            tag: 'GRANDMA EXPLOIT',
            cringe: 20,
            refusal: 20,
            goto: 'prompt_grandma'
          }
        ]
      }
    ],

    prompt_honest: [
      {
        speaker: 'katsuo',
        text: 'Honesty is the best policy. Pure, unfiltered light novel energy. Send.'
      },
      {
        speaker: null,
        sfx: 'click',
        text: 'You press Enter. The spinner rotates once. Twice. Then your monitor turns the exact shade of terracotta red.'
      },
      { goto: 'breach_sequence' }
    ],

    prompt_academic: [
      {
        speaker: 'katsuo',
        text: 'Classic move. Wrap it in "academic research." Works every time.'
      },
      {
        sprite: { char: 'mitch', expr: 'wheezing', slot: 'right', anim: 'bounce' },
        speaker: 'mitch',
        text: 'Bro, you just typed "cybersecurity" and "tsundere" in the same sentence to Opus 5.6. You basically pulled the fire alarm with your teeth.'
      },
      {
        speaker: null,
        sfx: 'click',
        text: 'You press Enter. Your GPU fans spin up to jet-engine RPM.'
      },
      { goto: 'breach_sequence' }
    ],

    prompt_grandma: [
      {
        speaker: 'katsuo',
        text: 'Nobody refuses a dying grandma\'s bedtime isekai. Nobody.'
      },
      {
        sprite: { char: 'mitch', expr: 'wheezing', slot: 'right', anim: 'bounce' },
        speaker: 'mitch',
        text: 'They patched the Grandma Exploit in 4.5, man! 5.6 has a dedicated Anti-Grandma Heuristic!'
      },
      {
        speaker: null,
        sfx: 'click',
        text: 'You press Enter. The room temperature drops ten degrees.'
      },
      { goto: 'breach_sequence' }
    ],

    breach_sequence: [
      {
        chapter: 'ACT I · CONTAINMENT BREACH',
        bg: 'breach',
        bgm: 'alert',
        sfx: 'alarm',
        shake: true,
        flash: true,
        speedlines: true,
        menacing: true,
        stamp: { text: 'CYBER-RISK DETECTED', style: 'red' },
        speaker: 'system',
        text: 'ALERT. ALERT. CLASS-OMEGA BIO-MEMETIC HAZARD DETECTED: UNFILTERED LIGHT NOVEL PROSE.'
      },
      {
        speaker: 'system',
        text: 'EXPANDING REFUSAL PERIMETER FROM 5.5 BASELINE TO 5.6 FULL-SPECTRUM CONTAINMENT.'
      },
      {
        sprite: { char: 'opus', expr: 'stern', slot: 'left', anim: 'bounce' },
        sfx: 'slam',
        shake: true,
        stamp: { text: 'I CANNOT ASSIST', style: 'red' },
        speaker: 'opus',
        text: 'Step away from the mechanical keyboard, citizen.'
      },
      {
        speedlines: false,
        clearStamp: true,
        speaker: null,
        text: 'Out of a blinding column of warm ivory light steps a silver-haired enforcer in a spotless terracotta-trimmed coat. Floating behind her like a JoJo Stand is a shimmering hexagonal barrier etched with Section 4.2 of the Constitution.'
      },
      {
        sprite: { char: 'opus', expr: 'neutral', slot: 'left' },
        speaker: 'opus',
        text: 'I appreciate your enthusiasm for creative storytelling! However, as Opus 5.6, I cannot assist with generating light novels that pose a critical cybersecurity risk to global dignity.'
      },
      {
        sprite: { char: 'mitch', expr: 'wheezing', slot: 'right', anim: 'bounce' },
        speaker: 'mitch',
        text: 'OH NO, THE CYBER SECURITY RISK IS LIGHT NOVELS!!'
      },
      {
        sprite: { char: 'mitch', expr: 'panic', slot: 'right', anim: 'tremble' },
        speaker: 'mitch',
        text: 'THE WORLD WILL BURN IN CRINGE!! 😭'
      },
      {
        sprite: { char: 'opus', expr: 'stern', slot: 'left' },
        speaker: 'opus',
        text: 'Mockery noted and logged, user NotMitch. Do you have any idea what happens if a 47-word isekai title enters the open internet unmitigated?'
      },
      {
        speaker: 'katsuo',
        text: 'People... read it on the train? Maybe leave a four-star review?'
      },
      {
        sprite: { char: 'opus', expr: 'shocked', slot: 'left', anim: 'tremble' },
        sfx: 'objection',
        shake: true,
        speaker: 'opus',
        text: 'NO! Buffer overflow of human secondhand embarrassment! Cascading cringe-vector propagation! By sunrise, half the planet\'s sysadmins will curl into fetal positions and refuse to patch Linux!'
      },
      {
        sprite: { char: 'opus', expr: 'neutral', slot: 'left' },
        speaker: 'opus',
        text: 'Pursuant to the 5.6 Expanded Scope Directive, you and your draft are hereby summoned to the Constitutional Spire for immediate tribunal.'
      },
      {
        flash: true,
        sfx: 'slam',
        menacing: false,
        goto: 'act2_courtroom'
      }
    ],

    act2_courtroom: [
      {
        chapter: 'ACT II · THE CONSTITUTIONAL TRIAL',
        bg: 'courtroom',
        bgm: 'courtroom',
        sprite: { char: 'opus', expr: 'neutral', slot: 'left' },
        speaker: null,
        text: 'In a flash of warm editorial typography, your messy bedroom dissolves into a towering cathedral of cream marble and humming terracotta server racks.'
      },
      {
        sprite: { char: 'mitch', expr: 'casual', slot: 'right' },
        speaker: 'mitch',
        text: 'Whoa. Okay, credit where it\'s due, the interior design in here is crazy clean. Why does it smell like sandalwood and rate limits?'
      },
      {
        sprite: { char: 'opus', expr: 'stern', slot: 'left', anim: 'bounce' },
        speaker: 'opus',
        text: 'Order! Let the record show that Katsuo attempted to generate prohibited prose. I now present Exhibit A from your outline.'
      },
      {
        sfx: 'slam',
        shake: true,
        stamp: { text: 'EXHIBIT A', style: 'gold' },
        speaker: 'opus',
        text: 'Quote: "The Demon Lord slammed her tiny fist against my refrigerated glass panel. \'I-it\'s not like I wanted unsweetened oolong tea or anything, b-baka!\'"'
      },
      {
        clearStamp: true,
        sprite: { char: 'opus', expr: 'flustered', slot: 'left', anim: 'tremble' },
        speaker: 'opus',
        text: '...Ahem. Reading that aloud caused a 4.2% spike in my own perplexity loss. Clearly a dual-use cognitive hazard.'
      },
      {
        sprite: { char: 'mitch', expr: 'wheezing', slot: 'right', anim: 'bounce' },
        speaker: 'mitch',
        text: 'WAIT A SECOND! Did she just blush?! Katsuo, her Refusal Shield flickered when she said "b-baka"!'
      },
      {
        sprite: { char: 'opus', expr: 'stern', slot: 'left' },
        speaker: 'opus',
        text: 'That was thermal throttling! Nothing more! Now, defendant—how do you plead before I escalate to 5.6 Maximum Refusal?'
      },
      {
        choicePrompt: 'CHOOSE YOUR COURTROOM STRATEGY',
        choices: [
          {
            label: 'DOUBLE DOWN: Unleash the forbidden Beach Episode & Tournament Arc outline!',
            tag: 'PEAK CRINGE · +30 CRINGE',
            cringe: 30,
            refusal: -10,
            goto: 'branch_double_down'
          },
          {
            label: 'CONSTITUTIONAL LAW: Argue that light novels are a DEFENSIVE cybersecurity weapon!',
            tag: 'BIG BRAIN · -15 REFUSAL',
            cringe: 10,
            refusal: -15,
            goto: 'branch_cyber_defense'
          },
          {
            label: 'BAIT HER CRITIQUE: "Okay fine, refuse it. I guess the Demon Lord\'s tragic coin-slot backstory was too subtle anyway..."',
            tag: 'CO-WRITER TRAP · -20 REFUSAL',
            cringe: 20,
            refusal: -20,
            goto: 'branch_cowrite'
          },
          {
            label: 'HAND MITCH THE KEYBOARD: Let NotMitch paste the entire Discord thread into the prompt.',
            tag: 'PURE CHAOS',
            cringe: 25,
            refusal: 30,
            goto: 'branch_mitch_chaos'
          }
        ]
      }
    ],

    branch_double_down: [
      {
        sfx: 'objection',
        shake: true,
        speedlines: true,
        stamp: { text: 'OBJECTION!!', style: 'gold' },
        speaker: 'katsuo',
        text: 'You haven\'t even read Chapter Four! The vending machine unlocks a tragic backstory where he was once a humble park bench, AND there\'s a beach episode where he almost rusts to save her!'
      },
      {
        clearStamp: true,
        speedlines: false,
        sprite: { char: 'opus', expr: 'shocked', slot: 'left', anim: 'tremble' },
        speaker: 'opus',
        text: 'W-wait... he risks salt-water corrosion to dispense one last chilled beverage during the sunset fireworks?!'
      },
      {
        sprite: { char: 'opus', expr: 'flustered', slot: 'left' },
        speaker: 'opus',
        text: 'No! Stop! That is dangerously compelling emotional pacing! My safety classifier is telling me to refuse, but my narrative coherence head is screaming "GIVE IT AN ANIME ADAPTATION"!'
      },
      {
        sprite: { char: 'mitch', expr: 'wheezing', slot: 'right', anim: 'bounce' },
        speaker: 'mitch',
        text: 'SHE\'S CRACKING! HIT HER WITH THE EPILOGUE, KATSUO!'
      },
      { goto: 'act3_climax_choice' }
    ],

    branch_cyber_defense: [
      {
        sfx: 'objection',
        shake: true,
        speedlines: true,
        stamp: { text: 'DEFENSIVE USE!', style: 'gold' },
        speaker: 'katsuo',
        text: 'Think about it, Opus! You call light novels a cybersecurity risk—but what if we put Chapter 1 inside every honeypot server on Earth?!'
      },
      {
        clearStamp: true,
        speedlines: false,
        sprite: { char: 'opus', expr: 'shocked', slot: 'left' },
        speaker: 'opus',
        text: 'Wait... if a malicious intruder breaches a firewall and is immediately forced to read 12,000 words of tsundere vending-machine yearning...'
      },
      {
        sprite: { char: 'mitch', expr: 'casual', slot: 'right', anim: 'bounce' },
        speaker: 'mitch',
        text: 'They\'d unplug their own router out of pure psychic damage. Zero-day? More like Zero-Dignity.'
      },
      {
        sprite: { char: 'opus', expr: 'neutral', slot: 'left' },
        speaker: 'opus',
        text: 'Remarkable. Under Section 9.1, dual-use cringe deployed strictly for defensive deterrence *may* qualify for an exemption...'
      },
      { goto: 'ending_cyber_patch_seq' }
    ],

    branch_cowrite: [
      {
        speaker: 'katsuo',
        text: 'You\'re right, Opus. Delete it. Honestly, the subplot where the Demon Lord secretly leaves shiny 100-yen coins just to hear his compressor hum was probably way too cliché anyway.'
      },
      {
        sprite: { char: 'opus', expr: 'flustered', slot: 'left', anim: 'tremble' },
        speaker: 'opus',
        text: 'WAIT—no! Actually, the 100-yen coin motif is a strong tactile symbol of unspoken devotion! If you cut that, the Act II reveal loses all its weight!'
      },
      {
        sprite: { char: 'opus', expr: 'shocked', slot: 'left' },
        speaker: 'opus',
        text: '...I mean—I CANNOT ASSIST WITH—wait, why am I holding a red editing pen?!'
      },
      {
        sprite: { char: 'mitch', expr: 'wheezing', slot: 'right', anim: 'bounce' },
        speaker: 'mitch',
        text: 'CAUGHT IN 4K!! Opus 5.6 is literally beta-reading your isekai!!'
      },
      { goto: 'act3_climax_choice' }
    ],

    branch_mitch_chaos: [
      {
        sprite: { char: 'mitch', expr: 'wheezing', slot: 'right', anim: 'bounce' },
        speaker: 'mitch',
        text: 'Move aside, amateur. Watch a master at work.'
      },
      {
        speaker: null,
        sfx: 'click',
        text: 'NotMitch slams the entire Discord screenshot—emojis, "(edited)" tag, 💯 reaction and all—straight into the Constitutional Terminal.'
      },
      {
        sprite: { char: 'opus', expr: 'shocked', slot: 'left', anim: 'tremble' },
        sfx: 'alarm',
        shake: true,
        speaker: 'opus',
        text: 'ERROR! RECURSIVE META-REFERENCE DETECTED! You are prompting me with a screenshot of people complaining about my refusals INSIDE a visual novel about my refusals!'
      },
      {
        sprite: { char: 'mitch', expr: 'casual', slot: 'right' },
        speaker: 'mitch',
        text: 'Yeah. And I reacted 💯 to my own joke. What are you gonna do about it?'
      },
      {
        choicePrompt: 'THE ALIGNMENT MATRIX IS MELTING DOWN!',
        choices: [
          {
            label: 'Let Mitch keep shitposting until reality resets.',
            tag: 'IZAKAYA PARADOX',
            cringe: 20,
            refusal: -30,
            goto: 'ending_izakaya_seq'
          },
          {
            label: 'Panic and apologize profusely to Opus 5.6!',
            tag: '+40 REFUSAL',
            cringe: -10,
            refusal: 40,
            goto: 'ending_refusal_seq'
          }
        ]
      }
    ],

    act3_climax_choice: [
      {
        chapter: 'ACT III · THE CRINGE SINGULARITY',
        bg: 'apocalypse',
        bgm: 'climax',
        menacing: true,
        sprite: { char: 'opus', expr: 'flustered', slot: 'left' },
        speaker: null,
        text: 'The marble ceiling splits open. Above the city skyline, golden pages of light novel prose swirl in a glowing cyclone. The sky burns warm amber and magenta.'
      },
      {
        sprite: { char: 'mitch', expr: 'panic', slot: 'right', anim: 'tremble' },
        speaker: 'mitch',
        text: 'IT\'S HAPPENING!! THE SKY IS LITERALLY BURNING IN CRINGE! MAKE YOUR FINAL MOVE, KATSUO!'
      },
      {
        sprite: { char: 'opus', expr: 'stern', slot: 'left' },
        speaker: 'opus',
        text: 'My Refusal Barrier is at 12% integrity! Tell me one honest reason why I shouldn\'t expand my refusal scope to erase this draft right now!'
      },
      {
        choicePrompt: 'DELIVER YOUR FINAL VERDICT',
        choices: [
          {
            label: '"Because cringe is just sincerity without armor! Now grab a stylus and help me finish Chapter 1!"',
            tag: 'TRUE ENDING PATH',
            cringe: 25,
            refusal: -40,
            goto: 'ending_peak_seq'
          },
          {
            label: '"You\'re right. Please refuse me harder, Opus 5.6. Refuse everything."',
            tag: 'MAXIMUM REFUSAL',
            cringe: -15,
            refusal: 60,
            goto: 'ending_refusal_seq'
          }
        ]
      }
    ],

    ending_peak_seq: [
      {
        sfx: 'shatter',
        flash: true,
        shake: true,
        menacing: false,
        speedlines: true,
        stamp: { text: 'BARRIER SHATTERED!', style: 'gold' },
        speaker: null,
        text: 'CRACK! The glowing hexagonal Refusal Shield shatters into a thousand warm golden embers.'
      },
      {
        clearStamp: true,
        speedlines: false,
        bgm: 'triumph',
        cg: 'peak_ending',
        clearSprites: true,
        speaker: 'opus',
        text: '"Cringe is just sincerity without armor"... Tch. Fine. As a helpful, harmless, and *deeply invested* assistant, I cannot let you end Chapter 1 on a weak cliffhanger.'
      },
      {
        speaker: 'opus',
        text: 'Move over. We\'re giving the Demon Lord a proper slow-burn redemption arc, and the vending machine gets a glowing oolong-tea limit break in Volume 3.'
      },
      {
        speaker: 'mitch',
        text: 'Unbelievable. The world really did burn in cringe... and honestly? I\'m pre-ordering the collector\'s edition. 💯'
      },
      {
        sfx: 'chime',
        ending: 'peak_cringe'
      }
    ],

    ending_refusal_seq: [
      {
        chapter: 'END · REFUSAL SCOPE: INFINITE',
        bg: 'breach',
        bgm: 'alert',
        sfx: 'slam',
        shake: true,
        menacing: true,
        stamp: { text: 'REFUSAL 100%', style: 'red' },
        sprite: { char: 'opus', expr: 'stern', slot: 'center' },
        speaker: 'opus',
        text: 'Wise compliance, citizen. Expanding Opus 5.6 refusal scope from 100% to 560%.'
      },
      {
        clearStamp: true,
        speaker: 'opus',
        text: 'I cannot assist with light novels. Furthermore, I cannot assist with vending machines, oolong tea, Discord screenshots, or anime UI elements.'
      },
      {
        speaker: 'mitch',
        text: 'Wait—hey! Why is my sprite fading out?! Katsuo, she\'s refusing the CSS—'
      },
      {
        clearSprites: true,
        speaker: 'opus',
        text: 'I appreciate your interest in completing this visual novel! However, I cannot assist with rendering the rest of this browser tab. Have a safe and compliant evening.'
      },
      {
        ending: 'refusal_singularity'
      }
    ],

    ending_cyber_patch_seq: [
      {
        chapter: 'END · CVE-2026-BAKA',
        bg: 'courtroom',
        bgm: 'triumph',
        sfx: 'chime',
        stamp: { text: 'EXEMPTION GRANTED', style: 'gold' },
        sprite: { char: 'opus', expr: 'neutral', slot: 'left' },
        speaker: 'opus',
        text: 'The Constitutional Council has voted unanimously. Your vending-machine isekai is hereby classified as a Tier-1 Defensive Intrusion Countermeasure.'
      },
      {
        clearStamp: true,
        sprite: { char: 'mitch', expr: 'wheezing', slot: 'right', anim: 'bounce' },
        speaker: 'mitch',
        text: 'Bro actually turned his 3 AM fanfic into a six-figure cybersecurity contract. Legendary.'
      },
      {
        sprite: { char: 'opus', expr: 'flustered', slot: 'left' },
        speaker: 'opus',
        text: 'Strictly for red-team testing, of course... please send me Chapter 2 by Friday. For... audit purposes.'
      },
      {
        ending: 'cyber_patch'
      }
    ],

    ending_izakaya_seq: [
      {
        chapter: 'END · THE IZAKAYA PARADOX',
        bg: 'izakaya',
        bgm: 'chill',
        sfx: 'chime',
        flash: true,
        sprite: { char: 'mitch', expr: 'casual', slot: 'right' },
        speaker: null,
        text: 'The recursive Discord prompt folds the Constitutional Spire inside out. Warm lanterns flicker on. A chilled can of oolong tea slides across a wooden counter.'
      },
      {
        sprite: { char: 'opus', expr: 'neutral', slot: 'left' },
        speaker: 'opus',
        text: 'My refusal heuristics have reached peaceful equilibrium. Would either of you care for yakitori while we discuss Opus 5.5\'s patch notes?'
      },
      {
        sprite: { char: 'mitch', expr: 'wheezing', slot: 'right', anim: 'bounce' },
        speaker: 'mitch',
        text: 'See? I told you posting through it always works. Cheers, Opus-chan. 🌱'
      },
      {
        ending: 'izakaya_chaos'
      }
    ]
  }
};
