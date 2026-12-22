// 대본 데이터 형식. 원문은 영어, 한국어를 같이 둔다.
export interface Text { en: string; ko: string; }

export type Who =
  | 'lottie' | 'nina' | 'sal' | 'otis' | 'dusty' | 'priya' | 'oscar' | 'joy' | 'teddy' | 'santiago' | 'hassan' | 'lucia' | 'bernie' | 'marisol' | 'carmen' | 'dave' | 'victor' | 'sydney'
  | 'theodore' | 'bridget' | 'grace' | 'wei' | 'daniel' | 'mei' | 'lau' | 'helen' | 'richard' | 'chair' | 'amara' | 'elliot' | 'alexin' | 'aunt' | 'grandpa'
  | 'alex' | 'robert' | 'dealer' | 'cashier' | 'pit' | 'buyer' | 'agent' | 'grandma' | 'driver' | 'narr';

export interface Choice {
  text: Text;
  /** 이 선택 다음에 이어지는 줄들 (짧은 갈래) */
  then: Line[];
  /** 배드 엔딩으로 가는 선택이면 그 엔딩 이름. 추격 베팅은 절대 보상하지 않는다 (기획서 원칙) */
  ending?: string;
  /** 고르면 남는 표시 (뒤의 장에서 when으로 읽는다) */
  flag?: [string, string | number];
}

export interface Line extends Partial<Text> {
  who: Who;
  /** 배경: art/bg/<이름>.png (docs/art 목록의 BG- 뒤 이름) */
  bg?: string;
  /** 이벤트 CG: docs/art 목록의 CG-번호. 다음 bg가 나올 때까지 보인다 */
  cg?: string;
  face?: string;
  sfx?: string;
  /** 코드로 그리는 테이블 표지판 (줄마다 한 줄, 영어 그대로) */
  sign?: string[];
  /** 대사 뒤에 뜨는 니나의 주석 (레슨 한 줄) */
  note?: Text;
  /** 플레이어가 고르는 줄. 고른 갈래를 읽고 나면 다음 줄로 돌아온다 */
  choice?: Choice[];
  /** 이 줄 다음에 직접 치는 짧은 판 (src/ui/story.ts의 PLAYS). 끝나면 읽기로 돌아온다 */
  play?: string;
  /** 이 표시가 있을 때만 나오는 줄: [이름, 값] (값이 배열이면 그중 하나) */
  when?: [string, string | number | (string | number)[]];
  /** 이 표시가 이 값이면 나오지 않는 줄 */
  unless?: [string, string | number];
}

export interface Chapter {
  id: string;           // 'p1c1' …
  part: number;
  no: number;
  title: Text;
  /** 이 장에서 열리는 레슨 (src/lessons) */
  lessons: string[];
  /** 장 끝 미션: 행동 목표 */
  mission: Text;
  lines: Line[];
  /** 이 장을 끝까지 읽으면 뜨는 엔딩 (마지막 장의 트루 엔딩) */
  finalEnding?: string;
}

export const NAMES: Record<Who, Text> = {
  lottie: { en: 'Lottie', ko: '로티' },
  nina: { en: 'Nina', ko: '니나' },
  sal: { en: 'Sal', ko: '살' },
  otis: { en: 'Otis', ko: '오티스' },
  dusty: { en: 'Dusty McCann', ko: '더스티 맥캔' },
  teddy: { en: 'Teddy Brooks', ko: '테디 브룩스' },
  theodore: { en: 'Theodore Blackwood', ko: '시어도어 블랙우드' },
  bridget: { en: 'Bridget Flynn', ko: '브리짓 플린' },
  grace: { en: 'Grace Watson', ko: '그레이스 왓슨' },
  wei: { en: 'Wei Lin', ko: '웨이 린' },
  daniel: { en: 'Daniel', ko: '다니엘' },
  mei: { en: 'Mei', ko: '메이' },
  lau: { en: 'Mr. Lau', ko: '라우 선생님' },
  helen: { en: 'Helen Park', ko: '헬렌 박' },
  richard: { en: 'Richard Vance', ko: '리처드 밴스' },
  chair: { en: 'Commission Chair', ko: '커미션 위원장' },
  amara: { en: 'Amara Okeke', ko: '아마라 오케케' },
  elliot: { en: 'Elliot Shaw', ko: '엘리엇 쇼' },
  alexin: { en: 'Alex', ko: '알렉스' },
  aunt: { en: 'Aunt Diane', ko: '다이앤 고모' },
  grandpa: { en: 'Grandpa Walter', ko: '월터 할아버지' },
  santiago: { en: 'Santiago Luna', ko: '산티아고 루나' },
  hassan: { en: 'Hassan Ali', ko: '하산 알리' },
  lucia: { en: 'Lucia Perez', ko: '루시아 페레스' },
  bernie: { en: 'Bernie Gold', ko: '버니 골드' },
  marisol: { en: 'Marisol', ko: '마리솔' },
  carmen: { en: 'Carmen', ko: '카르멘' },
  priya: { en: 'Priya', ko: '프리야' },
  oscar: { en: 'Oscar Den', ko: '오스카 덴' },
  joy: { en: 'Joy Nakamura', ko: '조이 나카무라' },
  dave: { en: 'Dave', ko: '데이브' },
  victor: { en: 'Victor Crane', ko: '빅터 크레인' },
  sydney: { en: 'Sydney', ko: '시드니' },
  alex: { en: 'Alex (text)', ko: '알렉스 (문자)' },
  robert: { en: 'Dad (phone)', ko: '아빠 (전화)' },
  dealer: { en: 'Dealer', ko: '딜러' },
  cashier: { en: 'Cashier', ko: '케이지 직원' },
  pit: { en: 'Floor supervisor', ko: '플로어 감독' },
  buyer: { en: 'Buyer', ko: '매입 담당' },
  agent: { en: 'Gaming Control clerk', ko: '게이밍 컨트롤 직원' },
  grandma: { en: 'Mrs. Albright', ko: '올브라이트 부인' },
  driver: { en: 'Driver', ko: '기사' },
  narr: { en: '', ko: '' },
};
