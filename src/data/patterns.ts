// Independently authored campus behavior, in the same five blocks as the quiz.
// The editorial regression samples and holdout answers are kept in tests only.
const rows: Record<string,string> = {
  yanami:   'BACDDBA ABCCCA BBABDD ACABBC BCACCCA',
  lemon:    'DACBAAB CABBAD AADABC DABBAD CDDABBD',
  komari:   'ACBCBBC BBDCCD DBCDCC ADDDCC CBDBBBC',
  nukumizu: 'ABDCBCD BABBCC CDBDBD DBCDDD CADDDAB',
  emilia:   'BDCACDA AAADAC CABBAB BCACCA BDABBBC',
  rem:      'BCADBDC BDBDDC CBCBAB ABCACC CBADCBC',
  ram:      'DDDCCCD DAAABC DDBABD DDBDDD AACAAAB',
  subaru:   'CAABAAB ACABAA ACAACA BAABBB BDBABBA',
  chitoge:  'DACBABA CBABAD ABCBCB DAABAB DBCABAD',
  kosaki:   'BBCDDDA BBBCCC BBADAB ACCDCC BBABCCC',
  marika:   'CCDDCAA ADABAC ACAAAA BCAADC ADCABBC',
  raku:     'BDDACDC BACDDC CDBCDD DBBABA AAABADA',
  bocchi:   'ACBCDBD DBDCCD DBCDCC CDBDAB DBDDBBB',
  kita:     'CACAAAA ACCBDA ACABAA BAACDB BCBCCDA',
  nijika:   'CCDACAA ADADDC CCBCDB BCACBA BABCDDA',
  ryo:      'ABBCACD DAAACD DDBACD CDBDDB DDDABBD',
  kaguya:   'BCACBBC BBDBBC CBCBAB ABBACC AABDAAC',
  miyuki:   'CCABBCC AAABDD ACCBCA BBBAAA AABBABD',
  chika:    'CACAAAB CCCBAA AABACD CAABBB DDBCDAA',
  ishigami: 'ABBCDCD BBBDDC DBCDBB ADBDCB DBDDDBB',
  frieren:  'ABBCBCD BABACB CBBDAC ADCDCB CDDBBBB',
  fern:     'BCDCBDC ABAABC CBABBB ABCACA AACBABC',
  stark:    'BBDBDDA CBBDDA BADCDB DCACAB BCADCBA',
  himmel:   'CACACAA AACDAC ABBAAA BCABCC CDAABBC',
  hachiman: 'ABBCCCD DADABC DBCDBC CDBDAD CADAACB',
  yukino:   'ACACCCC AAAABC CDBBBB BBBAAA AACBDAC',
  yui:      'BACDDAA BBCBCA BCACDD ACACBC BCACCDA',
  iroha:    'CACDAAC CDCBBA ACBBDB BBACDA BCBCDDA',
  mitsuha:  'BCBDBDB BBDCAB BBABAA BCDBDC DBABBCD',
  taki:     'DCBBACB AAADBD ABBAAA ABBBDD AACADAD',
  miki:     'CDDDCAA AABACC ADBAAB DBCBCD CBAAACC',
  teshi:    'BCDBACC CAADDD CDBCCD BABBAB BABADAA',
};
export const patterns = Object.fromEntries(Object.entries(rows).map(([id,row])=>{
  const choices = row.replaceAll(' ','');
  if (!/^[A-D]{32}$/.test(choices)) throw new Error('角色行为编码不完整 ' + id);
  return [id,choices];
}));
