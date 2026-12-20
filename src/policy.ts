import { LIMIT } from './model'

// Normalize separators and camelCase before checking field semantics.
function words(s:string) {
  return s.normalize('NFKD').replace(/\p{M}/gu,'').replace(/([a-z])([A-Z])/g,'$1 $2')
    .toLowerCase().replace(/ı/g,'i').replace(/ə/g,'e').replace(/[^\p{L}]+/gu,' ').trim()
}
// JavaScript's ASCII word boundary misses Cyrillic words. All patterns below
// run on normalized label tokens, including separators introduced by words().
const riskyContext = /(?<!\p{L})(check ?out|payment|pay|billing|bank(?:ing)?|credit ?card|wallet|stripe|paypal|cardholder|cvv|cvc|debit|log ?in|sign ?in|sign ?up|register|registration|auth(?:entication)?|security|password|passkey|verify|verification|recovery|mfa|otp|patient|medical|health|insurance|tax|identity|passport|kyc|anmeldung|zahlung|odeme|odenis|giris|оплата|платежи?|вход|регистрация|авторизация|пароль|банк|медицинские|здоровье|подтверждение|здравоохранение|sifre|parol|tesdiq|dogrulama|saglamliq|saglik|anmelden|bezahlen|kasse|uberweisung|passwort|kennwort|gesundheit)(?!\p{L})/u
const sensitive = /(?<!\p{L})(pass(?:word|code|wd|phrase)?s?|p(?:w|wd)|pin|code|otp|mfa|tfa|two ?factor|one ?time|token|key|api|fa|access|login|secret|private|seed|recovery|phrase|answer|credential|captcha|auth|user ?name|user ?id|confirm|name|surname|first ?name|last ?name|email|e mail|mail|mobile|phone|tel|telephone|contact|fax|address|street|zip|postal|postcode|city|state|country|region|location|birth(?:day|date)?|dob|birthday|age|gender|race|ethnicity|sexual|religion|politics|salary|income|employer|social|ssn|ssin|national|taxpayer|tin|license|licence|driver|id ?(?:card|number)|number|account|acct|iban|swift|routing|bank|beneficiary|card\w*|cc|cvv\w*|cvc\w*|csc|pan|expiry|expiration|expires|exp|crypto|payment|debit|credit|money|balance|blood|medical|medication|diagnosis|symptoms?|prescription|sensitive|confidential|signature|sifre|parol|kod|kimlik|kart\w*|hesab|telefon|mebleg(?:in?|ler)?|hesap|kodu|adres|dogrulama|sexsiyyet|vesiqe|unvan|soyad|dogum|passwort|kennwort|karte|kreditkarte|kontonummer|adresse|anschrift|geburtstag|geburtsdatum|vorname|nachname|rufnummer|handy|telefonnummer|postleitzahl|plz|versicherungsnummer|kartennummer|sicherheitscode|tan|mot de passe|contrasena|tarjeta|senha|пароль|код|карт\p{L}*|телефон|адрес|паспорт|счет|почта|номер|имя|фамилия|рождения|данные|личные|секрет|диагноз|медицинская|инн|снилс)(?!\p{L})/u
const compact = /password|passcode|passwd|passphrase|securitycode|creditcard|debitcard|cardholder|cardno|cardnum|expdate|ccnum|ccname|ccexp|twofactor|multifactor|cvc|cvv|secret|token|onetime|apikey|privatekey|nationalid|socialsecurity|accountno|bankaccount|routingnum|taxid|birthdate|fullname|firstname|lastname|email|phonenumber|пароль|паспорт|карта|телефон|код|почта|护照|密码|密碼|银行卡|验证码|身份证|パスワード|كلمةالمرور/
const positive = /(?<!\p{L})(title|subject|summary|description|body|message|notes?|comments?|commentary|details?|feedback|review|story|bio|content|text|post|article|thoughts?|reason|suggestion|proposal|idea|project|brief|report|caption|issue|request|question|response|topic|category|priority|department|format|type|draft|editor|nachricht|betreff|beschreibung|kommentar|notiz|titel|mesaj|basliq|qeyd|movzu|metn|serh|tesvir|aciqlama|aciklama|konu|yorum|тема|описание|сообщение|комментарий|texte|objet|sujet|titre|mensaje|descripcion)(?!\p{L})/u
export function blockedContext(s:string){
  const normalized=words(s)
  return riskyContext.test(normalized) || /checkout|payment|password|signin|creditcard|billing|banking/.test(normalized.replaceAll(' ',''))
}
export function blockedPage(url:string){
  const u = new URL(url)
  const part=u.hostname+' '+u.pathname+' '+u.search+' '+u.hash
  try{return blockedContext(decodeURIComponent(part))}catch{return true}
}
export function eligibleLabel(s:string, hints=""){
  if(!s || s.length+hints.length>2500)return false
  const w=words(s+' '+hints)
  return !blockedContext(w) && !sensitive.test(w) && !compact.test(w.replaceAll(' ','')) && positive.test(words(s))
}
// Values are also checked in the worker. A field that becomes unsafe is removed.
export function safeValue(raw:unknown):raw is string {
  if(typeof raw!=='string'||raw.length>LIMIT||!raw.trim())return false
  const s=raw.normalize('NFKC').replace(/[\u200b-\u200f\u2060\ufeff]/g,'')
  if(!/\p{L}/u.test(s) || /[\p{Nd}](?:[\s\p{P}]*[\p{Nd}]){5}/u.test(s))return false
  if(/(?:^|[^\p{L}])(?:şifr[əe]|sifre|parol|şifrəni[zn]?|код|пароль|паспорт|kennwort|passwort|kartennummer|sicherheitscode|pin[ -]?kodu|doğrulama[ -]?kodu|təsdiq[ -]?kodu)(?!\p{L})/iu.test(s))return false
  if(/(?:password|passcode|secret|passphrase|api[ _-]?key|authorization[ :]+bearer|private[ _-]?key|пароль|şifrə)/iu.test(s))return false
  if(/\S@\S|(?:https?:\/\/|www\.)\S*[?&#]|[A-Za-z0-9_+/=-]{30,}/i.test(s))return false
  if(/\b(?:[a-z]{2}\d{2}(?:[ -]?[a-z\d]){9,}|(?:AKIA[A-Z0-9]{16}|(?:sk|pk|ghp|xox[baprs])[-_][a-z\d_-]{6,})|eyJ[a-z0-9_-]+\.)/i.test(s))return false
  if(/\b(?:pass(?:word|phrase|code|wd)|pwd|pin|secrets?|tokens?|credentials?|private[ _-]?key|api[ _-]?key|card(?:[ -]?number)?|cvv|cvc|verification[ -]?code|security[ -]?code|otp|ssn|passport|iban|sifre|şifrə|parol|passwort|пароль)\b/i.test(s))return false
  return true
}
