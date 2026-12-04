// Only this validated, public subset may be shipped to the browser.
export const officialTestingUrl='https://play.google.com/apps/testing/com.kova.budget';

// Gallery images describe one dated QA run, not necessarily today's development build.
export function verifyPresentationPin(config,capture) {
 if(!/^[a-f0-9]{40}$/.test(config.presentationSource)||capture.sourceCommit!==config.presentationSource||
    !/^\d+(?:\.\d+)+$/.test(config.presentationVersionName)||capture.appVersionName!==config.presentationVersionName||
    !Number.isSafeInteger(config.presentationVersionCode)||config.presentationVersionCode<1||Number(capture.appVersionCode)!==config.presentationVersionCode||
    capture.data!=='FICTIONAL_SYNTHETIC_ONLY'||capture.status!=='PASS')
  throw Error('Native presentation must match its verified capture version, source commit and synthetic-data evidence.');
}

export function validClosedTestingUrl(url) {
 return url==null||url===officialTestingUrl;
}

export function publicRelease(config) {
 const followUrl='https://www.instagram.com/kova_money/';
 if(config.followUrl!==followUrl)throw Error('Review the launch channel before changing it');
 let validStore=false;
 try{const url=new URL(config.storeUrl);validStore=url.origin==='https://play.google.com'&&url.pathname==='/store/apps/details'&&url.searchParams.get('id')==='com.kova.budget'&&!url.username&&!url.password;}catch{}
 if(config.publicDownloadAvailable&&(!validStore||config.storeListingVerified!==true))throw Error('Downloads require a verified official Google Play listing');
 if(config.supportEmail!=='contact@kovacompass.app'||config.closedTest?.emailSubject!=='KOVA Android beta')throw Error('Review the closed-test application mailbox');
 const testingUrl=config.closedTest.testingUrl??null;
 if(!validClosedTestingUrl(testingUrl))throw Error('Closed testing requires the official KOVA Google Play opt-in URL');
 const applicationUrl='mailto:'+config.supportEmail+'?subject='+encodeURIComponent(config.closedTest.emailSubject);
 if(config.appVersionScope!=='DEVELOPMENT_SOURCE_NOT_PUBLIC_PLAY'||!/^\d+(?:\.\d+)+$/.test(config.appVersionName)||!Number.isSafeInteger(config.appVersionCode)||config.appVersionCode<1)throw Error('Development version must be explicitly distinguished from the Play listing');
 return {available:config.publicDownloadAvailable===true&&validStore&&config.storeListingVerified===true,storeUrl:validStore?config.storeUrl:null,followUrl,testingUrl,applicationUrl,developmentVersion:config.appVersionName,developmentVersionCode:config.appVersionCode};
}
