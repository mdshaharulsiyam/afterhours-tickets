# ভিডিও ২ — Express-এ নিজের হাতে Role Middleware লিখি

**সময় প্রায় ১০ মিনিট।** ভিডিও ১-এর একই Afterhours project ও একই তিনটি request ব্যবহার করুন। নির্দেশগুলো আগে পড়ে নিন। Code ধীরে ধীরে টাইপ করুন। পুরো file paste করলে ক্লাসের শেখার অংশটা বাদ পড়বে।

## রেকর্ড করার আগে

- আলাদা local practice copy-তে কাজ করুন। MongoDB Atlas connection ও `backend/.env` প্রস্তুত রাখুন। Live server-এ কোনো পরিবর্তন করবেন না।
- Terminal-এ project root থেকে `npm test` চালিয়ে সব test pass করছে দেখুন। Screen এবং voice পরীক্ষা করুন। Editor-এর font বড় করুন। Facecam থাকলে code-এর বাইরে রাখুন।
- `backend/auth/session.js`-এর শেষে শুধু `requireRole` function-টিকে নিচের অস্থায়ী version দিয়ে প্রতিস্থাপন করুন। এতে অনুশীলন চলাকালে সবার জন্য role-নির্ভর route বন্ধ থাকবে। বাকি code একই রাখুন।
- তিনটি tab খুলুন। সেগুলো হলো `backend/auth/session.js`, `backend/users/routes.js` এবং `backend/test/access.test.js`। নিজের password, token, database URL বা ব্যক্তিগত account দেখাবেন না।

```js
export function requireRole(role) {
  return (req, res, next) => {
    return res.status(403).json({ error: 'You do not have permission.' })
  }
}
```

## ০:০০–০:৫৫ · আজকের সমস্যা

[প্রথম ভিডিওর gate আর backstage উদাহরণটি মনে করিয়ে দিন।]

গত ক্লাসে আমরা তিনজনকে নিয়ে কথা বলেছিলাম। একজন login করেনি। একজন Attendee। আর একজন Admin। আজকে তিনজনই একই request পাঠাবে, GET /api/users। আপনাদের কাজ হলো তিনটা status code আগে লিখে রাখা। ক্লাসের শেষে দেখব আমাদের code আপনাদের উত্তর মেনে চলে কি না।

আমি practice copy-তে একটা পরিবর্তন করে রেখেছি। এখন যে কেউ role check পর্যন্ত পৌঁছালেই 403 পায়। এমনকি Admin-ও। আজকে আমরা এটাকে ঠিক করব। তারপর একই function অন্য একটা route-এ ব্যবহার করে দেখব।

## ০:৫৫–২:০০ · আগে একটা test চালাই

[Project root-এর terminal-এ টাইপ করুন।]

```sh
node --test --test-name-pattern="anonymous, attendee" backend/test/access.test.js
```

[প্রথম test-এর লাইনগুলো দেখান। Terminal-এর actual আর expected পাশাপাশি দেখান।]

একটা test-কে আপাতত শিক্ষক হিসেবে ভাবুন। শিক্ষক প্রশ্ন দিয়েছেন, সঙ্গে সঠিক উত্তর নিজের কাছে রেখেছেন। আমাদের server কী উত্তর দিল সেটা test মিলিয়ে দেখছে।

প্রথম request-এ কোনো cookie নেই। আমরা আশা করছি 401। দ্বিতীয় request-এ Attendee-র cookie আছে। এখানে আশা করছি 403। তৃতীয় request-এ Admin-এর cookie আছে। আমরা চেয়েছিলাম 200, কিন্তু পেলাম 403। এই লাল লেখাটা আজকে খুব কাজে লাগল। আমরা ঠিক কোন আচরণটা বদলাতে চাই সেটা বুঝতে পারছি।

এই test একটা আলাদা অস্থায়ী MongoDB replica set-এ demo user তৈরি করে। আলাদা করে Postman-এ password লিখতে হচ্ছে না। কাজ শেষে test নিজেই নিজের data সরিয়ে ফেলে।

## ২:০০–৩:১০ · Request কোন পথে যাচ্ছে?

[backend/app.js-এ /api/users খুঁজুন। তারপর backend/users/routes.js খুলুন।]

```js
users.use(authenticate, requireRole('admin'))
```

এই লাইনটা বাম থেকে ডানে পড়ি। প্রথমে authenticate, তারপর requireRole। এখানে users একটা Express Router। আমরা use দিয়েছি বলে এই লাইনের পরে এই router-এর GET আর PATCH, দুটোতেই check চলবে।

এখন প্রশ্ন, requireRole-এর ভেতরে আমরা user পাব কোথায়? একটু আগে authenticate চলেছে। চলুন ওই function-এর শেষের দুই লাইন দেখি।

```js
req.user = user
next()
```

Database থেকে যে user-টা যাচাই করে আনা হয়েছে তাকে request-এর সঙ্গে রেখে দিলাম। তারপর next ডাকলাম। একটা খাতার প্রথম পাতায় নামটা যাচাই করে লিখে পরের শিক্ষকের কাছে খাতা পাঠানোর মতো। পরের শিক্ষক একই খাতা পাচ্ছেন।

## ৩:১০–৪:২০ · Function কেন আরেকটা function ফেরত দেয়?

[session.js-এ অস্থায়ী requireRole-এর কাঠামো দেখান। দুই পাশে role আর req.user.role লিখুন।]

এখানে দুটো সময় আলাদা করে চিন্তা করি। Server যখন route তৈরি করে, তখনই আমরা বলে দিতে পারি এই দরজা দিয়ে ঢুকতে admin লাগবে। কিন্তু কে এই দরজায় আসবে সেটা তো তখন জানি না। সেটা জানব request আসার পরে।

তাই বাইরের function নেয় প্রয়োজনীয় role। ভেতরের function নেয় সেই মুহূর্তের request, response আর next। বাইরের function শেষ হয়ে যাওয়ার পরেও ভেতরের function role-এর মানটা মনে রাখতে পারে। JavaScript-এ এটাকে closure বলে।

আজকে শুধু এটুকু মনে রাখলেই হবে। role হলো দরজায় লেখা নিয়ম। req.user.role হলো যিনি এসেছেন তাঁর পরিচয়পত্রে লেখা কাজ।

## ৪:২০–৬:০৫ · এবার হাতে লিখি

[অস্থায়ী function-টিই ধাপে ধাপে আবার লিখুন। একবারে শেষ অংশ দেখাবেন না।]

```js
export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return res.status(403).json({ error: 'You do not have permission.' })
    }
    next()
  }
}
```

প্রথম লাইনে export দিলাম, কারণ আরেকটা file থেকে এই function import করব। এবার ভেতরের function return করলাম। এই function-টাই Express পরে চালাবে।

এখন if-এর মধ্যে আমি কী লিখছি দেখুন। এখানে তিনটা চিহ্ন মিলে হয়েছে strict inequality। দুটো role সমান না হলে এই block-এ ঢুকব। মায়ার role attendee, দরজায় দরকার admin। মিলছে? না। তাই response-এর status 403। সঙ্গে ছোট করে একটা JSON message পাঠালাম।

এখানে return কেন দিলাম? কারণ response পাঠানোর পরও JavaScript নিচের লাইন চালাতে পারে। আমরা চাই এখানেই function-এর কাজ শেষ হোক। তাই ওই return খুব গুরুত্বপূর্ণ।

এবার ভাবুন আরি এসেছে। admin আর admin একই। তাহলে if-এর ভেতরে যাবে? যাবে না। পরের লাইন next। এবার Express তালিকা দেখানোর function চালাতে পারবে।

[Save করুন। ছাত্রদের দিয়ে দুইটা input-এর জন্য আঙুল দিয়ে code অনুসরণ করান।]

## ৬:০৫–৭:০৫ · Router-এ জুড়ে দিই

[users/routes.js-এর বিদ্যমান import ও users.use লাইন দেখান। একই লাইন দ্বিতীয়বার যোগ করবেন না।]

```js
import { authenticate, requireRole } from '../auth/session.js'
```

আমাদের router এই নামেই function-টা import করছে। এখানে requireRole-এর পাশে bracket দিয়ে admin পাঠাচ্ছি, কারণ আমরা চাই ওটা আমাদের middleware বানিয়ে দিক। authenticate-এর পাশে bracket দিইনি, কারণ ওটা আগে থেকেই middleware।

যদি কেউ এই order উল্টে দেয়, তখন কী হবে? req.user এখনো তৈরি হয়নি। তাই role পড়তে গেলে error হতে পারে। Authentication-এর পরে Authorization রাখার একটা একদম বাস্তব কারণ দেখলাম।

[backend/bookings/routes.js দেখান।]

```js
bookings.use(authenticate, requireRole('attendee'))
payments.use(authenticate, requireRole('admin'))
```

একই function দুই জায়গায় ব্যবহার করলাম। শুধু কোন role প্রয়োজন সেটা বদলে গেল। এখন আলাদা করে দুটো permission function লিখতে হলো না।

## ৭:০৫–৮:২৫ · এবার ফল মিলিয়ে দেখি

[আগের test command আবার চালান। তারপর পুরো test suite চালান।]

```sh
npm test
```

এবার প্রথম test সবুজ হয়েছে। একটা ছোট ব্যাপার খেয়াল করুন। আমরা শুধু Admin-কে ঢুকতে দিতে গিয়ে ভুল করে Attendee-কেও ঢুকতে দিলাম কি না, সেটাও কিন্তু একই test-এ চেক হয়েছে।

[প্রথম test-এর নিচের অংশ দেখান।]

এখানে Admin একটা account-এর role বদলাচ্ছে। তারপর পুরোনো cookie দিয়ে আবার request যাচ্ছে। আশা করছি 401। কেন 403 চাইছি না? আগের ক্লাসের version-এর কথা মনে করুন। Role বদলানোর সময় database-এর version বেড়ে গেছে। পুরোনো token আর গ্রহণযোগ্য নেই। তাই প্রথম middleware-এই থামবে। এই উদাহরণটা বুঝলে 401 আর 403 মুখস্থ করতে হবে না।

## ৮:২৫–৯:৩৫ · Browser থেকে সরাসরি দেখি

[অন্য server একই port-এ চললে আগে সেটি বন্ধ করুন। Project root থেকে npm run dev চালান। দুইটি আলাদা browser profile-এ আগে থেকে demo account দিয়ে login করে রাখতে পারেন।]

তিনটি window-তেই আমি একই ঠিকানা খুলব, http://localhost:3000/api/users। প্রথমে login ছাড়া, তারপর Attendee, সবশেষে Admin। Network tab-এ শুধু Status column দেখি।

[প্রতিবার refresh দিন। শিক্ষার্থীদের আগে উত্তর দিতে বলুন।]

প্রথমে 401, তারপর 403, শেষে 200। এবার খেয়াল করুন, browser থেকে আমরা সরাসরি data চেয়েছি। কোনো menu button চাপিনি। তারপরও নিয়মটা কাজ করেছে। কারণ server নিজে সিদ্ধান্ত নিচ্ছে।

আরেকটা beginner mistake বলি। কেউ কেউ request body থেকে role নিয়ে check করে। কিন্তু form-এ কী পাঠানো হবে সেটা visitor বেছে নিতে পারে। তাই আমরা ব্যবহার করছি authenticate-এর তৈরি req.user।

## ৯:৩৫–১০:১৫ · ছোট চ্যালেঞ্জ

আপনারা এবার ভাবুন, নতুন একটা role হলো scanner। ও শুধু ticket check-in করবে। ওকে কি সব payment দেখার permission দেওয়া উচিত? যদি না দিতে চান, তাহলে payments router-এর কোন check-টা আলাদা করতে হবে?

আজকে আমরা একটা failing test দিয়ে শুরু করেছিলাম। তারপর request-এর পথ দেখলাম, middleware লিখলাম, আবার test চালালাম। আপনারাও নিজের project-এ একটা ছোট rule বেছে নিন। আগে লিখে ফেলুন কে ঢুকতে পারবে আর কে পারবে না। তারপর সেই নিয়মটা code-এ বসান।

**রেকর্ডিং শেষে** — practice copy-তে temporary version নেই এবং সব test পাস করছে নিশ্চিত করুন। দুইটি ভিডিও আলাদা করে ৮–১২ মিনিটের মধ্যে রাখুন। Unlisted YouTube অথবা Google Drive-এর viewing link একটি signed-out window-তে খুলে পরীক্ষা করুন।
