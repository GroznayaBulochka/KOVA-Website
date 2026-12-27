import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {publicationBlockers} from '../scripts/publication-policy.mjs';
import {officialTestingUrl} from '../scripts/release-data.mjs';
import {websiteDraftsMayBeMirrored} from '../scripts/current-website-legal.mjs';
import {checkPublicText,revision} from './alpha-documents.mjs';
const config=JSON.parse(await readFile(new URL('../release-config.json',import.meta.url),'utf8'));
let checks=0;
const check=(label,candidate,expected)=>{
 const actual=publicationBlockers(candidate);
 if(expected===null)assert.deepEqual(actual,[],label);
 else for(const blocker of expected)assert.ok(actual.includes(blocker),label+': '+blocker);
 checks++;
};
check('Current owner-approved informational site can publish',config,null);
assert.equal(config.legalApproved,false);
assert.equal(config.operatorLegalQualified,false);
assert.equal(config.supportContactOperationallyVerified,false);
check('Website approval is required',{...config,publicationApproved:false},['publicationApproved']);
check('Hosting remains required',{...config,hostingVerified:false},['hostingVerified']);
check('HTTPS origin remains required',{...config,canonicalOrigin:'http://kovacompass.app'},['canonicalOrigin']);
check('Prelaunch cannot enable downloads',{...config,publicDownloadAvailable:true},['prelaunch.publicDownloadAvailable=false']);
check('Prelaunch cannot advertise a download URL',{...config,storeUrl:'https://play.google.com/store/apps/details?id=com.kova.budget'},['prelaunch.storeUrl=null']);
check('Prelaunch can link to the official opt-in independently of public downloads',{...config,closedTest:{...config.closedTest,testingUrl:officialTestingUrl}},null);
check('Prelaunch can retain the private application mailbox when opt-in is absent',{...config,closedTest:{...config.closedTest,testingUrl:null}},null);
check('Prelaunch rejects unofficial opt-in links',{...config,closedTest:{...config.closedTest,testingUrl:'https://play.google.com/apps/testing/com.example.budget'}},['closedTest.testingUrl']);
check('An official opt-in link cannot be treated as a public download',{...config,publicDownloadAvailable:true,storeUrl:officialTestingUrl},['prelaunch.publicDownloadAvailable=false','prelaunch.storeUrl=null']);
check('Prelaunch cannot enable sales',{...config,premium:{...config.premium,salesAvailable:true}},['prelaunch.premium.salesAvailable=false']);
check('Prelaunch cannot enable analytics',{...config,websiteAnalytics:{...config.websiteAnalytics,enabled:true}},['prelaunch.websiteAnalytics.enabled=false','websiteAnalytics.accountConfigurationVerified']);
assert.equal(config.legalState,'CLOSED_ALPHA_PUBLISHED_TERMS');
for(const device of ['phone','wear']){
 const closedAlphaDocuments={...config.closedAlphaDocuments,[device]:'INTERNAL_TEST'};
 check('Reject stale internal-test scope for '+device,{...config,closedAlphaDocuments},['prelaunch.closedAlphaDocuments.'+device+'=CLOSED_ALPHA']);
}
for(const legalState of ['DRAFT_OWNER_INPUT_REQUIRED','APPROVED',undefined]){
 check('Only the closed-alpha documents may accompany the prelaunch site',{...config,legalState},['prelaunch.legalState=CLOSED_ALPHA_PUBLISHED_TERMS']);
}
check('Publishing alpha documents does not imply legal review',{...config,legalApproved:true},['prelaunch.legalApproved=false']);
// Only sanitized, separately pinned files are eligible, even if a future
// owner record grants broader approvals. Use synthetic data for leak tests.
assert.equal(websiteDraftsMayBeMirrored({
 publicationAuthorized:true,legalReviewComplete:true,effectiveDateApproved:true,
 publisher:{privateAddressPublicationAuthorized:true}
}),false);
assert.doesNotThrow(()=>checkPublicText(revision+' · Vladyslav Konohrai · contact@kovacompass.app','safe'));
for(const sample of ['OWNER_INPUT_REQUIRED','DRAFT','00-000','Synthetic   Street, 12']){
 assert.throws(()=>checkPublicText(sample,'fixture','Synthetic Street 12'),/fixture:/);
}
const product={...config,publicationProfile:'PRODUCT_LAUNCH'};
check('Product launch still needs the unresolved qualifications',product,['operatorLegalQualified','supportContactOperationallyVerified','legalApproved']);
check('No profile defaults to the strict product policy',{...config,publicationProfile:undefined},['operatorLegalQualified','supportContactOperationallyVerified','legalApproved']);
check('Unknown profile cannot bypass approval',{...config,publicationProfile:'anything'},['publicationProfile','legalApproved']);
check('A fully qualified fixture may use the product profile',{...product,operatorLegalQualified:true,supportContactOperationallyVerified:true,legalApproved:true},null);
console.log(JSON.stringify({result:'PASS',checks,scope:'Website publication authorization is separate from product/legal qualification'}));
