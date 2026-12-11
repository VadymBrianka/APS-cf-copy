import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';

export default function ScannerScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [scannedData, setScannedData] = useState<string | null>(null);

  if (!permission) return <View />;

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Потрібен доступ до камери для QR-кодів</Text>
        <Pressable style={styles.btn} onPress={requestPermission}>
          <Text style={styles.btnText}>Надати доступ</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={({ data }) => {
          if (!scannedData) {
            setScannedData(data);
          }
        }}
      />
      {scannedData && (
        <View style={styles.overlay}>
          <Text style={styles.overlayText}>Розпізнано: {scannedData}</Text>
          <Pressable
            style={styles.btn}
            onPress={() => router.back()}
          >
            <Text style={styles.btnText}>Повернутись до партій</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  text: { fontSize: 15, marginBottom: 12, textAlign: 'center' },
  btn: { backgroundColor: '#15803d', padding: 12, borderRadius: 10 },
  btnText: { color: '#fff', fontWeight: '700' },
  overlay: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  overlayText: { fontSize: 14, fontWeight: '700', marginBottom: 10 },
});
