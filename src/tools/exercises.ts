import type { Pair } from '../i18n/lang';

export type Muscle =
  | 'chest' | 'shoulders' | 'rear' | 'biceps' | 'triceps' | 'forearms' | 'abs' | 'obliques'
  | 'quads' | 'inner' | 'hams' | 'glutes' | 'calves' | 'lats' | 'traps' | 'lower';

export const MUSCLES: Record<Muscle, { name: Pair; plain: Pair }> = {
  chest: { name: ['Chest', 'Chest'], plain: ['front of the upper body', 'நெஞ்சு'] },
  shoulders: { name: ['Shoulders', 'Shoulders'], plain: ['front and side delts', 'தோள்பட்டை'] },
  rear: { name: ['Rear shoulders', 'Rear shoulders'], plain: ['back of the shoulder', 'தோள் பின்பக்கம்'] },
  biceps: { name: ['Biceps', 'Biceps'], plain: ['front of the arm', 'கை முன்பக்கம்'] },
  triceps: { name: ['Triceps', 'Triceps'], plain: ['back of the arm', 'கை பின்பக்கம்'] },
  forearms: { name: ['Forearms', 'Forearms'], plain: ['grip', 'முன்கை, பிடி'] },
  abs: { name: ['Abs', 'Abs'], plain: ['front of the stomach', 'வயிறு'] },
  obliques: { name: ['Obliques', 'Obliques'], plain: ['sides of the waist', 'இடுப்பு பக்கவாட்டு'] },
  quads: { name: ['Quads', 'Quads'], plain: ['front of the thigh', 'தொடை முன்பக்கம்'] },
  inner: { name: ['Inner and outer thigh', 'Inner & outer thigh'], plain: ['the hip machines', 'தொடை உள், வெளி பக்கம்'] },
  hams: { name: ['Hamstrings', 'Hamstrings'], plain: ['back of the thigh', 'தொடை பின்பக்கம்'] },
  glutes: { name: ['Glutes', 'Glutes'], plain: ['hips', 'இடுப்பு பின்பக்கம்'] },
  calves: { name: ['Calves', 'Calves'], plain: ['lower leg', 'கெண்டைக்கால்'] },
  lats: { name: ['Back (lats)', 'Back (lats)'], plain: ['the V shape', 'முதுகு, V shape'] },
  traps: { name: ['Upper back', 'Upper back'], plain: ['between neck and shoulders', 'மேல் முதுகு'] },
  lower: { name: ['Lower back', 'Lower back'], plain: ['the support belt', 'கீழ் முதுகு'] },
};

export type Kit = 'rack' | 'smith' | 'cable' | 'machine' | 'dumbbell' | 'barbell' | 'body' | 'bag' | 'cardio';
export const KITS: Record<Kit, Pair> = {
  rack: ['Power rack', 'Power rack'], smith: ['Smith machine', 'Smith machine'], cable: ['Cables', 'Cables'],
  machine: ['Machine', 'Machine'], dumbbell: ['Dumbbells', 'Dumbbells'], barbell: ['Barbell', 'Barbell'],
  body: ['Bodyweight', 'Bodyweight'], bag: ['Sandbag', 'Sandbag'], cardio: ['Cardio', 'Cardio'],
};

export interface Exercise { id: string; name: string; muscle: Muscle; also?: Muscle[]; kit: Kit; cue: Pair; easy?: boolean; big?: boolean }

const x = (id: string, name: string, muscle: Muscle, kit: Kit, cue: Pair, o: Partial<Exercise> = {}): Exercise =>
  ({ id, name, muscle, kit, cue, ...o });

/** Matched to the machines on the Brutal floor. Exercise names stay in English, the way everyone says them in the gym. */
export const EXERCISES: Exercise[] = [
  x('bench', 'Barbell bench press', 'chest', 'rack', ['Feet flat, shoulder blades squeezed. Touch the chest, then press.', 'பாதம் தரையில, shoulder blades இறுக்கி வை. Bar நெஞ்சை தொட்டு மேல தள்ளு.'], { also: ['triceps', 'shoulders'], big: true }),
  x('smithincline', 'Smith incline press', 'chest', 'smith', ['Bench at 30 degrees. Lower the bar to the upper chest.', 'Bench 30 degree. Bar-அ மேல் நெஞ்சுக்கு இறக்கு.'], { also: ['shoulders', 'triceps'], easy: true, big: true }),
  x('dbpress', 'Dumbbell press', 'chest', 'dumbbell', ['Go deep, keep the wrists straight, press up and slightly in.', 'நல்லா கீழ இறக்கு, மணிக்கட்டு நேரா வை, மேல தள்ளு.'], { also: ['triceps'], easy: true, big: true }),
  x('pecdeck', 'Pec deck fly', 'chest', 'machine', ['Soft elbows. Hug a tree, hold one second.', 'முழங்கை லேசா மடக்கி, மரத்தை கட்டிப்பிடிக்கிற மாதிரி. ஒரு second hold.'], { easy: true }),
  x('cablefly', 'Cable crossover', 'chest', 'cable', ['Lean in a little. Bring the hands together below the chest.', 'கொஞ்சம் முன்னாடி சாஞ்சு, ரெண்டு கையையும் நெஞ்சுக்கு கீழ சேர்.']),
  x('pushup', 'Push-up', 'chest', 'body', ['One straight line from head to heel. Knees down if it is too hard.', 'தலை முதல் கால் வரை ஒரே நேர்கோடு. கஷ்டமா இருந்தா முட்டி போட்டு பண்ணு.'], { also: ['triceps', 'abs'], easy: true }),

  x('ohp', 'Overhead press', 'shoulders', 'rack', ['Squeeze the glutes, ribs down, push the bar past your face.', 'வயிறு இறுக்கு, bar முகத்தை ஒட்டி மேல போகணும்.'], { also: ['triceps'], big: true }),
  x('dbshoulder', 'Seated dumbbell press', 'shoulders', 'dumbbell', ['Back on the pad. Lower until the elbows pass your ears.', 'முதுகு pad-ல ஒட்டி. முழங்கை காதுக்கு கீழ வர வரை இறக்கு.'], { also: ['triceps'], easy: true, big: true }),
  x('lateral', 'Lateral raise', 'shoulders', 'dumbbell', ['Light weight. Lead with the elbows, stop at shoulder height.', 'கம்மி weight போதும். முழங்கை முன்னாடி, தோள் உயரத்துல நிறுத்து.'], { easy: true }),
  x('cablelateral', 'Cable lateral raise', 'shoulders', 'cable', ['Stand side-on. Slow on the way down.', 'பக்கவாட்டுல நில்லு. இறக்கும்போது மெதுவா.']),

  x('reardeck', 'Rear delt fly machine', 'rear', 'machine', ['Chest on the pad. Open the arms wide, do not shrug.', 'நெஞ்சு pad-ல. கையை அகலமா விரி, தோளை தூக்காத.'], { easy: true }),
  x('facepull', 'Face pull', 'rear', 'cable', ['Rope to the forehead, elbows high. Good for your posture.', 'Rope-அ நெத்திக்கு இழு, முழங்கை மேல. Posture-க்கு நல்லது.'], { also: ['traps'], easy: true }),

  x('curl', 'Dumbbell curl', 'biceps', 'dumbbell', ['Elbows stay by your side. No swinging.', 'முழங்கை உடம்பை ஒட்டியே. ஆட்டாத.'], { easy: true }),
  x('cablecurl', 'Cable curl', 'biceps', 'cable', ['Squeeze at the top, count three on the way down.', 'மேல squeeze, இறக்கும்போது மூணு எண்ணு.'], { easy: true }),
  x('hammer', 'Hammer curl', 'biceps', 'dumbbell', ['Thumbs up all the way. Builds arm thickness.', 'கட்டைவிரல் மேல பார்த்த மாதிரி. கை தடிமனுக்கு.'], { also: ['forearms'], easy: true }),
  x('incurl', 'Incline dumbbell curl', 'biceps', 'dumbbell', ['Lean back, let the arms hang, curl without moving the elbows.', 'பின்னாடி சாஞ்சு கையை தொங்க விடு. முழங்கை அசையாம curl பண்ணு.']),

  x('pushdown', 'Triceps pushdown', 'triceps', 'cable', ['Lock the elbows at your ribs, push until straight.', 'முழங்கையை விலாவோட lock பண்ணு, நேராகுற வரை தள்ளு.'], { easy: true }),
  x('ropeover', 'Overhead rope extension', 'triceps', 'cable', ['Big stretch behind the head, then extend.', 'தலைக்கு பின்னாடி நல்லா stretch, அப்புறம் நீட்டு.']),
  x('closegrip', 'Close-grip bench press', 'triceps', 'rack', ['Hands shoulder-width, elbows tucked in.', 'கை தோள் அகலம், முழங்கை உள்ள.'], { also: ['chest'] }),
  x('benchdip', 'Bench dip', 'triceps', 'body', ['Back close to the bench, small range if the shoulder complains.', 'முதுகு bench ஒட்டி. தோள் வலிச்சா கம்மியா இறங்கு.'], { easy: true }),

  x('farmer', 'Farmer walk', 'forearms', 'dumbbell', ['Heavy dumbbells, tall posture, walk 30 steps.', 'Heavy dumbbell, நேரா நில்லு, 30 step நட.'], { also: ['traps'], easy: true }),
  x('wrist', 'Wrist curl', 'forearms', 'dumbbell', ['Forearm on the bench. Slow, high reps.', 'முன்கை bench-ல. மெதுவா, reps அதிகம்.'], { easy: true }),

  x('crunch', 'Cable crunch', 'abs', 'cable', ['Curl the ribs to the hips. The arms only hold the rope.', 'விலாவை இடுப்பு பக்கம் சுருட்டு. கை rope பிடிக்க மட்டும்.']),
  x('legraise', 'Leg raise', 'abs', 'body', ['Press the lower back down. Stop before it lifts.', 'கீழ் முதுகு தரையில ஒட்டியே இருக்கணும்.'], { easy: true }),
  x('plank', 'Plank', 'abs', 'body', ['Squeeze everything. 30 good seconds beat 2 lazy minutes.', 'எல்லாத்தையும் இறுக்கு. ஒழுங்கான 30 second போதும்.'], { also: ['lower'], easy: true }),

  x('sideplank', 'Side plank', 'obliques', 'body', ['Hips high, body in one line.', 'இடுப்பு மேல, உடம்பு ஒரே line.'], { easy: true }),
  x('woodchop', 'Cable wood chop', 'obliques', 'cable', ['Turn from the ribs with straight arms.', 'கை நேரா, விலாவுல இருந்து திரும்பு.']),
  x('bagcarry', 'Sandbag shoulder carry', 'obliques', 'bag', ['Bag on one shoulder, stay upright, change sides.', 'Bag ஒரு தோள்ல, நேரா நட, பக்கம் மாத்து.'], { also: ['traps', 'quads'] }),

  x('squat', 'Barbell squat', 'quads', 'rack', ['Safety bars set. Sit between the heels, knees out, drive up.', 'Safety bar போட்டுக்கோ. குதிகாலுக்கு நடுவுல உட்காரு, முட்டி வெளிய, மேல எழு.'], { also: ['glutes', 'hams'], big: true }),
  x('legpress', '45° leg press', 'quads', 'machine', ['Lower back stays on the pad. Never lock the knees hard.', 'கீழ் முதுகு pad-ஐ விட்டு எழக்கூடாது. முட்டியை முழுசா lock பண்ணாத.'], { also: ['glutes'], easy: true, big: true }),
  x('legext', 'Leg extension', 'quads', 'machine', ['Hold one second at the top. Lower slowly.', 'மேல ஒரு second hold. மெதுவா இறக்கு.'], { easy: true }),
  x('goblet', 'Goblet squat', 'quads', 'dumbbell', ['Dumbbell at the chest, elbows inside the knees.', 'Dumbbell நெஞ்சு கிட்ட, முழங்கை முட்டிக்கு உள்ள.'], { also: ['glutes'], easy: true, big: true }),
  x('lunge', 'Walking lunge', 'quads', 'dumbbell', ['Long step, back knee almost touches the mat.', 'நீளமா step வை, பின் முட்டி mat தொடுற மாதிரி.'], { also: ['glutes', 'hams'] }),

  x('adductor', 'Hip adductor', 'inner', 'machine', ['Sit tall, squeeze in, hold one second.', 'நேரா உட்கார்ந்து உள்பக்கம் அழுத்து, ஒரு second hold.'], { easy: true }),
  x('abductor', 'Hip abductor', 'inner', 'machine', ['Push out with control. Do not bounce.', 'வெளிப்பக்கம் மெதுவா தள்ளு. Bounce பண்ணாத.'], { also: ['glutes'], easy: true }),

  x('rdl', 'Romanian deadlift', 'hams', 'barbell', ['Push the hips back, bar close to the legs, flat back.', 'இடுப்பை பின்னாடி தள்ளு, bar காலை ஒட்டி, முதுகு நேரா.'], { also: ['glutes', 'lower'], big: true }),
  x('legcurl', 'Leg curl', 'hams', 'machine', ['Curl hard, lower in three seconds.', 'நல்லா மடக்கு, மூணு second-ல இறக்கு.'], { easy: true }),
  x('dbrdl', 'Dumbbell RDL', 'hams', 'dumbbell', ['Soft knees. Stop when the hamstrings pull.', 'முட்டி லேசா மடக்கி. தொடை பின்னாடி இழுக்குற இடத்துல நிறுத்து.'], { also: ['glutes'], easy: true, big: true }),

  x('hipthrust', 'Smith hip thrust', 'glutes', 'smith', ['Shoulders on the bench, chin down, squeeze at the top.', 'தோள் bench-ல, தாடை கீழ, மேல squeeze.'], { also: ['hams'] }),
  x('stepup', 'Step-up', 'glutes', 'dumbbell', ['Push through the heel. No jumping off the back leg.', 'குதிகால்ல அழுத்தி ஏறு. பின் காலால குதிக்காத.'], { also: ['quads'], easy: true }),

  x('calfpress', 'Calf press on leg press', 'calves', 'machine', ['Toes on the edge. Full stretch, full squeeze.', 'கால்விரல் edge-ல. முழு stretch, முழு squeeze.'], { easy: true }),
  x('calfraise', 'Standing calf raise', 'calves', 'smith', ['Pause at the top and at the bottom.', 'மேலயும் கீழயும் ஒரு pause.'], { easy: true }),

  x('pulldown', 'Lat pulldown', 'lats', 'machine', ['Chest up, pull with the elbows to the upper chest.', 'நெஞ்சு மேல, முழங்கையால மேல் நெஞ்சுக்கு இழு.'], { also: ['biceps'], easy: true, big: true }),
  x('row', 'Seated cable row', 'lats', 'machine', ['Sit tall. Pull to the stomach, squeeze the back.', 'நேரா உட்காரு. வயித்துக்கு இழு, முதுகை squeeze.'], { also: ['biceps', 'traps'], easy: true, big: true }),
  x('chestrow', 'Chest-supported row', 'lats', 'machine', ['Chest glued to the pad, so the lower back rests.', 'நெஞ்சு pad-ல ஒட்டியே. கீழ் முதுகுக்கு load இல்ல.'], { also: ['traps', 'biceps'], easy: true, big: true }),
  x('pullup', 'Pull-up', 'lats', 'rack', ['Start from a dead hang. Use a band if you need one.', 'முழுசா தொங்கி ஆரம்பி. தேவைன்னா band வெச்சுக்கோ.'], { also: ['biceps'], big: true }),

  x('shrug', 'Dumbbell shrug', 'traps', 'dumbbell', ['Straight up to the ears, no rolling.', 'நேரா காது வரை தூக்கு, சுத்தாத.'], { easy: true }),
  x('deadlift', 'Deadlift', 'lower', 'barbell', ['Bar over mid-foot, back flat, push the floor away.', 'Bar பாதத்துக்கு நடுவுல, முதுகு நேரா, தரையை தள்ளுற மாதிரி எழு.'], { also: ['glutes', 'hams', 'traps'], big: true }),
  x('backext', 'Superman hold', 'lower', 'body', ['Face down, lift the chest and legs, hold three seconds.', 'குப்புற படுத்து நெஞ்சு, கால் ரெண்டையும் தூக்கி மூணு second hold.'], { easy: true }),
];

export const exById = new Map(EXERCISES.map((e) => [e.id, e]));
