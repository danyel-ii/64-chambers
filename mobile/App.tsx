import React, { useEffect, useRef } from "react";
import { BackHandler, StatusBar, useColorScheme } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import * as SQLite from "expo-sqlite";
import * as Picker from "expo-image-picker";
import * as Manipulator from "expo-image-manipulator";
import * as Files from "expo-file-system/legacy";
import * as Documents from "expo-document-picker";
import * as Sharing from "expo-sharing";
import * as Print from "expo-print";
import html from "./generated.json";
const source = { html, baseUrl: "https://atlas.invalid/" };
const db = SQLite.openDatabaseSync("atlas.db");
db.execSync(
  "PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL); PRAGMA user_version=1;",
);
const MB = 1048576;
async function load(uri: string, limit: number) {
  const info = await Files.getInfoAsync(uri);
  if (!info.exists || info.size > limit) throw Error("size");
  return Files.readAsStringAsync(uri, { encoding: Files.EncodingType.Base64 });
}
async function handle(op: string, data: any) {
  switch (op) {
    case "keys":
      return JSON.stringify(
        db.getAllSync<{ k: string }>("SELECT k FROM kv").map((row) => row.k),
      );
    case "read":
      return (
        db.getFirstSync<{ v: string }>("SELECT v FROM kv WHERE k=?", data)?.v ??
        null
      );
    case "write":
      db.withTransactionSync(() => {
        for (const [k, v] of Object.entries(data as Record<string, string>))
          db.runSync("INSERT OR REPLACE INTO kv VALUES (?,?)", k, v);
      });
      break;
    case "delete":
      db.runSync("DELETE FROM kv WHERE k=?", data);
      break;
    case "import": {
      const r = await Documents.getDocumentAsync({
        copyToCacheDirectory: true,
      });
      if (r.canceled) return null;
      const uri = r.assets[0].uri;
      try {
        return await load(uri, 100 * MB);
      } finally {
        await Files.deleteAsync(uri, { idempotent: true });
      }
    }
    case "camera":
    case "choose": {
      const camera = op === "camera";
      if (camera && !(await Picker.requestCameraPermissionsAsync()).granted)
        throw Error();
      const r = await (
        camera ? Picker.launchCameraAsync : Picker.launchImageLibraryAsync
      )({ mediaTypes: ["images"], quality: 1, exif: false });
      if (r.canceled) return null;
      const x = r.assets[0];
      if (x.width * x.height > 40000000 || (x.fileSize || 0) > 15 * MB)
        throw Error("size");
      const clean = await Manipulator.manipulateAsync(x.uri, [], {
        format: Manipulator.SaveFormat.JPEG,
        compress: 0.94,
      });
      try {
        return await load(clean.uri, 15 * MB);
      } finally {
        await Files.deleteAsync(clean.uri, { idempotent: true });
      }
    }
    case "print":
    case "share": {
      if (!/^atlas\.(html|md|json|atlas)$|^recovery\.json$/.test(data.name))
        throw Error();
      const uri = Files.cacheDirectory + data.name;
      await Files.writeAsStringAsync(uri, data.b, {
        encoding: Files.EncodingType.Base64,
      });
      if (op === "print")
        await Print.printAsync({ html: await Files.readAsStringAsync(uri) });
      else await Sharing.shareAsync(uri);
      break;
    }
    default:
      throw Error();
  }
  return null;
}
export default function App() {
  const ref = useRef<WebView>(null);
  const dark = useColorScheme() === "dark";
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      ref.current?.injectJavaScript(
        "if(!window.back?.())window.ReactNativeWebView.postMessage('exit');true;",
      );
      return true;
    });
    return () => sub.remove();
  }, []);
  return (
    <SafeAreaProvider>
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: dark ? "#201f1b" : "#f8f6ef",
        }}
      >
        <StatusBar barStyle={dark ? "light-content" : "dark-content"} />
        <WebView
          ref={ref}
          source={source}
          originWhitelist={["*"]}
          allowFileAccess={false}
          setSupportMultipleWindows={false}
          javaScriptCanOpenWindowsAutomatically={false}
          textZoom={undefined}
          onShouldStartLoadWithRequest={(r) =>
            r.url === source.baseUrl || r.url === "about:blank"
          }
          onMessage={async (event) => {
            if (event.nativeEvent.data === "exit") {
              BackHandler.exitApp();
              return;
            }
            const { id, op, data } = JSON.parse(event.nativeEvent.data);
            function reply(value: string | null, error?: string) {
              ref.current?.injectJavaScript(
                "window.answer(..." +
                  JSON.stringify([id, value, error]) +
                  ");true;",
              );
            }
            try {
              reply(await handle(op, data));
            } catch (e) {
              reply(
                null,
                e instanceof Error && e.message === "size" ? "size" : "io",
              );
            }
          }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
