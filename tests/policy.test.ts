import {describe,expect,it} from 'vitest'
import {blockedPage,eligibleLabel,safeValue} from '../src/policy'
import {merge,supported,matchPattern,FIELD_LIMIT,LIMIT} from '../src/model'

describe('field policy',()=>{
  it.each(['Title','Project description','Issue details','Comment','subject','Feedback','projectType','Topic','Message','Betreff','Mesaj','Qeyd','Beschreibung'])('permits %s',s=>expect(eligibleLabel(s)).toBe(true))
  it.each(['','field2','password','security answer','userName','medical notes','card_number','creditCardNumber','creditcardnumber message','Billing Type','CVV2','cardholder','cc-exp','password_hint','oneTimeCode','key details','bank_account','address details','message Email','phone number','Private message','recovery phrase','note nationalId','details Tax ID','2FA code','title newPassword','field Type IBAN','Project Name','PIN','cardholder name','user details contact','summary symptoms','text cardNo','comment captcha','note swift','otp message','text Şifrə','message Passwort','text Пароль','message Patient ID','title passwordHint','message Health insurance','blood type','field msg password','message recoveryKey','personal identification number','message secure-code','notes encrypted API key','description birthdate','text mobile','title personal email','description salary'])('skips %s',s=>expect(eligibleLabel(s)).toBe(false))
  it.each(['checkout','payment','authentication','billing','login','sign-in','verify','patient','banking','reset%2Dpassword','register','credit-card','account/recovery'])('pauses on %s',p=>expect(blockedPage('https://example.test/'+p)).toBe(true))
  it.each(['',' ', '890', '555 123 8754','4111 1111 1111 1111','Test 4111-1111-1111-1111','abc 123-45-6789','user@example.test','passport ABC','IBAN: DE89 3704 0044 0532 0130 00','token: skip','api_key: something', 'otp 1234','sk-testexample012345','link https://site.test/a?token=test','a'.repeat(LIMIT+1),'Example １１１１１１１１','@ example secret','example 123\u200b456'])('suppresses sensitive values (%#)',s=>expect(safeValue(s)).toBe(false))
  it('keeps multiline ordinary drafts',()=>expect(safeValue('Release v2\nAdd the summary to the report.')).toBe(true))
})
describe('draft scope',()=>{
  it.each(['chrome://settings','file:///xyz','https://user:pass@work.test/','http://example.test','https://chromewebstore.google.com/detail/abc','about:blank','not a url'])('denies %s',s=>expect(supported(s)).toBe(false))
  it('permits HTTPS and loopback demos',()=>{
    expect(supported('https://work.test/')).toBe(true)
    expect(supported('http://127.0.0.1:8080/')).toBe(true)
    expect(matchPattern('https://work.test:8443/path')).toBe('https://work.test/*')
  })
  it('merges by form, clears deleted values and preserves timestamps',()=>{
    const a={kind:'text' as const,form:'a',field:'subject',value:'one'}
    const b={...a,form:'b'}
    const s=merge([],[a,b],5)
    expect(merge(s,[{...a,value:null}],10)).toEqual([{...b,updated:5}])
    expect(merge(s,[{...a,value:'two'}],12)).toEqual([{...b,updated:5},{...a,value:'two',updated:12}])
    expect(s).toHaveLength(2)
  })
  it('bounds the number of fields',()=>{
    const values=Array.from({length:FIELD_LIMIT+2},(_,i)=>({form:'a',field:String(i),kind:'text' as const,value:'test'}))
    expect(merge([],values,1)[0].field).toBe('2')
  })
})
describe('defensive patterns',()=>{
  it.each(['text 2FA', 'message stripe','text cvv2','notes PayPal','message verificationCode'])('blocks %s',s=>expect(eligibleLabel(s)).toBe(false))
  it.each(['password1234!','AKIAABCDEFGHIJKLMNOP','şifrə 345','authorization: Bearer abcde'])('excludes tokens and labeled secrets (%#)',s=>expect(safeValue(s)).toBe(false))
})
it('style classes can veto a field but cannot make it eligible',()=>{
  expect(eligibleLabel('field','input-text')).toBe(false)
  expect(eligibleLabel('message','payment-widget')).toBe(false)
})

describe('multilingual policy',()=>{
  it.each(['Тема','сообщение','Описание','Şərh','Təsvir','açıqlama'])('recognizes %s',s=>expect(eligibleLabel(s)).toBe(true))
  it.each(['Тема — номер карты','сообщение для входа: пароль','Описание адрес','text код','message Şifrə','Qeyd şəxsiyyət','Mesaj adres','Notiz Vorname','Titel Geburtsdatum','text كلمة المرور'])('filters %s',s=>expect(eligibleLabel(s)).toBe(false))
  it.each(['вход','оплата','регистрация','ödəniş','şifrə','doğrulama','anmelden','überweisung'])('excludes page %s',s=>expect(blockedPage('https://work.example/'+encodeURIComponent(s))).toBe(true))
  it.each(['Код 1234','Təsdiq kodu 1234','Şifre 1234','Kennwort ABC','Sicherheitscode 123','Doğrulama kodu 1234'])('excludes a labeled code %#',s=>expect(safeValue(s)).toBe(false))
})

 describe('East Asian privacy and malformed URLs',()=>{
  it.each(['message 密码','notes 電話號碼','description 認証コード','message 비밀번호'])('blocks sensitive labels %s',s=>expect(eligibleLabel(s)).toBe(false))
  it.each(['登录','付款','ログイン','결제'])('blocks sensitive routes %s',s=>expect(blockedPage('https://work.example/'+encodeURIComponent(s))).toBe(true))
  it.each(['密码 abc','認証コード abc','비밀번호 abc'])('blocks sensitive values %s',s=>expect(safeValue(s)).toBe(false))
  it.each(['not a url','https://user:pass@work.example/','https://work.example/%ZZ'])('fails closed for %s',s=>expect(blockedPage(s)).toBe(true))
})
