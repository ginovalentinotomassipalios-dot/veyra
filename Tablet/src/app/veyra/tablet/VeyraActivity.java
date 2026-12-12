package app.veyra.tablet;
import android.app.Activity;
import android.content.Intent;
import android.content.Context;
import android.content.ActivityNotFoundException;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.*;
import android.webkit.*;
import android.widget.TextView;
import android.widget.Toast;
import java.io.OutputStream;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;

public final class VeyraActivity extends Activity {
    private static final String START = "https://appassets.androidplatform.net/Veyra.html";
    private static final String LOCAL = "file:///android_asset/Veyra.html";
    private boolean fallback, ready;
    private static final String PENDING = "pending-export";
    private static final int SAVE=101, OPEN=102;
    private WebView web;
    private ValueCallback<Uri[]> incoming;
    private boolean printing;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(25,21,37));
        getWindow().setNavigationBarColor(Color.rgb(25,21,37));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(25,21,37));
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setBlockNetworkLoads(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true); // Storage Access Framework: only user-granted URI
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if(Build.VERSION.SDK_INT>=26)s.setSafeBrowsingEnabled(false); // every URL is resolved or rejected locally
        web.addJavascriptInterface(new Bridge(),"VeyraAndroid");
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
                String dst=r.getUrl().toString().split("#",2)[0]; return !START.equals(dst) && !LOCAL.equals(dst);
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r){
                if("data".equals(r.getUrl().getScheme()) || LOCAL.equals(r.getUrl().toString()))return null;
                if(START.equals(r.getUrl().toString()) && "GET".equals(r.getMethod())){
                    try{return new WebResourceResponse("text/html","UTF-8",getAssets().open("Veyra.html"));} catch(java.io.IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",null,new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e){
                if(r.isForMainFrame()) startupFailed();
            }
            @Override public void onReceivedHttpError(WebView v,WebResourceRequest r,WebResourceResponse e){
                if(r.isForMainFrame()) startupFailed();
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> result,FileChooserParams params){
                if(incoming!=null)incoming.onReceiveValue(null);
                incoming=result;
                Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE);
                try{startActivityForResult(i,OPEN);}catch(ActivityNotFoundException ex){incoming=null;result.onReceiveValue(null);say("No pude abrir el selector de archivos.");}
                return true;
            }
        });
        setContentView(web);
        try(java.io.InputStream in=getAssets().open("Veyra.html"); java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream()){
            byte[] b=new byte[8192]; int n; while((n=in.read(b))!=-1)bytes.write(b,0,n);
            web.loadDataWithBaseURL(START,bytes.toString("UTF-8"),"text/html",null,null);
        }catch(java.io.IOException e){startupFailed();}
        web.postDelayed(()->{if(!ready && !fallback)startupFailed();},5000);
    }
    private void startupFailed(){
        if(ready || web==null)return;
        if(!fallback){
            fallback=true;
            web.post(()->{if(!ready && web!=null)web.loadUrl(LOCAL);});
        }else{
            web.postDelayed(()->{
                if(ready || web==null || !LOCAL.equals(web.getUrl()))return;
                TextView error=new TextView(this);
                error.setText("No pude abrir el editor local de Veyra. Tus datos no se borraron. Cerrá la app y volvé a abrirla.");
                error.setTextColor(Color.WHITE);error.setPadding(32,48,32,24);
                error.setBackgroundColor(Color.rgb(25,21,37));setContentView(error);
            },1200);
        }
    }
    private void say(String message){Toast.makeText(this,message,Toast.LENGTH_LONG).show();}
    private final class Bridge{
        @JavascriptInterface public void started(){runOnUiThread(()->ready=true);}
        @JavascriptInterface public void save(String name,String data,String type){
            if(name==null || data==null || !(name.endsWith(".json")||name.endsWith(".txt")||name.endsWith(".veyra")) || data.length()>22000000) return;
            runOnUiThread(()->{
                java.io.File file=new java.io.File(getCacheDir(),PENDING);
                try(java.io.FileOutputStream out=new java.io.FileOutputStream(file)){
                    out.write(data.getBytes(StandardCharsets.UTF_8));
                    Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType(name.endsWith(".json")?"application/json":name.endsWith(".veyra")?"application/octet-stream":"text/plain");
                    i.putExtra(Intent.EXTRA_TITLE,name.replaceAll("[/\\\\]","_"));
                    startActivityForResult(i,SAVE);
                }catch(Exception ex){file.delete();say("No pude abrir el cuadro de guardado.");}
            });
        }
        @JavascriptInterface public void print(String name,String paper){
            runOnUiThread(()->{
                if(printing)return;
                try{
                    printing=true;
                    PrintDocumentAdapter a=web.createPrintDocumentAdapter(name);
                    PrintDocumentAdapter wrapped=new PrintDocumentAdapter(){
                        @Override public void onStart(){a.onStart();}
                        @Override public void onLayout(PrintAttributes old,PrintAttributes next,CancellationSignal c,LayoutResultCallback cb,Bundle b){a.onLayout(old,next,c,cb,b);}
                        @Override public void onWrite(PageRange[] p,ParcelFileDescriptor dest,CancellationSignal c,WriteResultCallback cb){a.onWrite(p,dest,c,cb);}
                        @Override public void onFinish(){try{a.onFinish();}finally{printDone();}}
                    };
                    PrintAttributes defaults=new PrintAttributes.Builder().setMediaSize("a4".equals(paper)?PrintAttributes.MediaSize.ISO_A4:"letter".equals(paper)?PrintAttributes.MediaSize.NA_LETTER:PrintAttributes.MediaSize.ISO_A5).setMinMargins(PrintAttributes.Margins.NO_MARGINS).setColorMode(PrintAttributes.COLOR_MODE_COLOR).build();
                    ((PrintManager)getSystemService(Context.PRINT_SERVICE)).print(name,wrapped,defaults);
                }catch(Exception e){printDone();say("No pude abrir la exportación a PDF.");}
            });
        }
    }
    private void printDone(){printing=false;if(web!=null)web.evaluateJavascript("window.dispatchEvent(new Event('afterprint'))",null);}
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==OPEN){
            if(incoming!=null){ValueCallback<Uri[]> cb=incoming;incoming=null;cb.onReceiveValue(result==RESULT_OK&&data!=null&&data.getData()!=null?new Uri[]{data.getData()}:null);}
        }else if(request==SAVE){
            java.io.File file=new java.io.File(getCacheDir(),PENDING);
            if(result==RESULT_OK&&data!=null&&data.getData()!=null){
                try(java.io.FileInputStream src=new java.io.FileInputStream(file);OutputStream dst=getContentResolver().openOutputStream(data.getData(),"wt")){
                    if(dst==null)throw new java.io.IOException();
                    byte[] buf=new byte[8192];int n;while((n=src.read(buf))!=-1)dst.write(buf,0,n);
                    say("Archivo guardado.");
                }catch(Exception ex){say("No pude escribir el archivo.");}
            }
            file.delete();
        }
    }
    @Override protected void onPause(){if(web!=null)web.evaluateJavascript("window.dispatchEvent(new Event('pagehide'))",null);super.onPause();}
    @Override protected void onDestroy(){if(incoming!=null){incoming.onReceiveValue(null);incoming=null;} if(web!=null){web.destroy();web=null;}super.onDestroy();}
}