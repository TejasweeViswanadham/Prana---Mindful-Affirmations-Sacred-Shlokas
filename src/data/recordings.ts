/**
 * Full-length recordings of each stotram on YouTube, played in-app through
 * YouTube's official embedded player. Picks were reviewed by the app owner.
 *
 * To change a recording, replace its youtubeId (the part after "watch?v=").
 * If an uploader disables embedding, the card still offers "Watch on YouTube".
 */

export interface StotramRecording {
  youtubeId: string;
  /** Short label shown on the chooser chip */
  label: string;
  /** Title as shown on YouTube, used for accessibility and the link */
  title: string;
  language?: 'Sanskrit' | 'Telugu';
}

export const STOTRAM_RECORDINGS: Record<string, StotramRecording[]> = {
  stotram_kanakadhara: [
    { youtubeId: 'fLEKXm-po2o', label: 'Rita Thyagarajan & Om Voices', title: 'Kanakadhara Stotram – Rita Thyagarajan & Om Voices' },
    { youtubeId: 'GqMld02f6j0', label: 'Sooryagayathri', title: 'Kanakadhara Stotram – Sooryagayathri' },
  ],
  stotram_siddha_kunjika: [
    { youtubeId: 'm8koxlMwZBQ', label: 'With lyrics', title: 'Siddha Kunjika Stotram with Lyrics' },
  ],
  stotram_mahishasura_mardini: [
    { youtubeId: 'm4nLtV8OSfQ', label: 'Aigiri Nandini', title: 'Aigiri Nandini – Mahishasura Mardini Stotram' },
  ],
  stotram_aditya_hridaya: [
    { youtubeId: 'Tok_1EiQOSA', label: 'Shubha Mudgal', title: 'Aditya Hridaya Stotra – Shubha Mudgal' },
    { youtubeId: 'jL0evSKIF30', label: 'Telugu', title: 'ఆదిత్య హృదయం – Aditya Hrudayam', language: 'Telugu' },
  ],
  stotram_lalitha_dhyana: [
    { youtubeId: 'dtvjEeeWXAs', label: 'Priya Sisters', title: 'Sri Lalitha Sahasranama – Priya Sisters' },
    { youtubeId: 'KkkB4KkPq08', label: 'Priya Sisters (Telugu)', title: 'లలిత సహస్రనామం – Priya Sisters (Telugu)', language: 'Telugu' },
  ],
  stotram_shiva_tandava: [
    { youtubeId: 'ZIKzQJYKJV0', label: 'Official', title: 'Shiv Tandav Stotram (Official)' },
  ],
  stotram_hanuman_chalisa: [
    { youtubeId: 'AETFvQonfV8', label: 'Hariharan', title: 'Shree Hanuman Chalisa – Hariharan (T-Series Bhakti Sagar)' },
    { youtubeId: '17ZHT4WbSfw', label: 'Hariharan (with lyrics)', title: 'Hanuman Chalisa – Hariharan, Hindi & English Lyrics (T-Series Bhakti Sagar)' },
  ],
  stotram_lingashtakam: [
    { youtubeId: '3G3e1UCK-5w', label: 'S.P. Balasubrahmanyam', title: 'Lingashtakam – S.P. Balasubrahmaniam (Shiva Roopa Darshan)' },
  ],
  stotram_vishnu_sahasranamam: [
    { youtubeId: 'ATflA6WOy0I', label: 'M.S. Subbulakshmi', title: 'Vishnu Sahasranamam – M.S. Subbulakshmi' },
  ],
  stotram_ganesha_pancharatnam: [
    { youtubeId: 'bgnEJM0C1Cg', label: 'Rajshri Soul', title: 'Mudakaratha Modakam | Ganesha Pancharatnam – Rajshri Soul' },
    { youtubeId: 'kJVdjMaObtA', label: 'Om Voices Junior', title: 'Ganesha Pancharatnam – Om Voices Junior' },
  ],
};

/** Search links for people who prefer their own music app. */
export function musicAppLinks(query: string) {
  const q = encodeURIComponent(query);
  return [
    { name: 'Spotify', url: `https://open.spotify.com/search/${q}` },
    { name: 'JioSaavn', url: `https://www.jiosaavn.com/search/${q}` },
    { name: 'YouTube Music', url: `https://music.youtube.com/search?q=${q}` },
  ];
}
