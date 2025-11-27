import React, { useEffect, useState } from "react";
import styles from "./styles/EncryptionVisualizer.module.css";

type Step = "idle" | "generatingKeys" | "encrypting" | "decrypting" | "done";

type Direction = "sent" | "received" | null;

type EncryptionVisualizerProps = {
  message: string | null;
  direction: Direction;
};

const truncate = (value: string | null, max = 120): string => {
  if (!value) return "";
  if (value.length <= max) return value;
  return `${value.slice(0, max)}…`;
};

const EncryptionVisualizer: React.FC<EncryptionVisualizerProps> = ({ message, direction }) => {
  const [step, setStep] = useState<Step>("idle");
  const [plaintext, setPlaintext] = useState("Hello from chat-e2ee");
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [privateKey, setPrivateKey] = useState<string | null>(null);
  const [ciphertext, setCiphertext] = useState<string | null>(null);
  const [decrypted, setDecrypted] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runDemo = async (text: string): Promise<void> => {
    try {
      setError(null);
      setStep("generatingKeys");
      setPlaintext(text);
      setCiphertext(null);
      setDecrypted(null);

      const algorithm: RsaHashedKeyGenParams = {
        name: "RSA-OAEP",
        modulusLength: 2048,
        publicExponent: new Uint8Array([0x01, 0x00, 0x01]),
        hash: "SHA-256"
      };

      const keyPair = await window.crypto.subtle.generateKey(algorithm, true, ["encrypt", "decrypt"]);

      const exportedPub = await window.crypto.subtle.exportKey("jwk", keyPair.publicKey);
      const exportedPriv = await window.crypto.subtle.exportKey("jwk", keyPair.privateKey);

      setPublicKey(JSON.stringify(exportedPub));
      setPrivateKey(JSON.stringify(exportedPriv));

      setStep("encrypting");
      const encoded = new TextEncoder().encode(text);
      const encrypted = await window.crypto.subtle.encrypt({ name: "RSA-OAEP" }, keyPair.publicKey, encoded);
      const encryptedBytes = new Uint8Array(encrypted);
      let encryptedBinary = "";
      for (let i = 0; i < encryptedBytes.byteLength; i += 1) {
        encryptedBinary += String.fromCharCode(encryptedBytes[i]);
      }
      const encryptedBase64 = window.btoa(encryptedBinary);
      setCiphertext(encryptedBase64);

      setStep("decrypting");
      const binaryString = window.atob(encryptedBase64);
      const decodedBytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i += 1) {
        decodedBytes[i] = binaryString.charCodeAt(i);
      }
      const decryptedBuffer = await window.crypto.subtle.decrypt(
        { name: "RSA-OAEP" },
        keyPair.privateKey,
        decodedBytes
      );
      const decryptedText = new TextDecoder().decode(decryptedBuffer);
      setDecrypted(decryptedText);

      setStep("done");
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error(e);
      setError("Your browser does not support the Web Crypto APIs used in this demo.");
      setStep("idle");
    }
  };

  useEffect(() => {
    if (!message) {
      return;
    }
    // Run demo whenever a new message arrives or is sent
    runDemo(message);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message, direction]);

  if (!message) {
    return null;
  }

  const stepLabel = (() => {
    switch (step) {
      case "generatingKeys":
        return "Generating key pair…";
      case "encrypting":
        return "Encrypting message…";
      case "decrypting":
        return "Decrypting message…";
      case "done":
        return "Demo finished";
      default:
        return "Click \"Replay demo\" to see the steps again.";
    }
  })();

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.title}>Encryption / Decryption Demo</div>
        <button type="button" className={styles.replayButton} onClick={() => runDemo(message)}>
          Replay demo
        </button>
      </div>
      <div className={styles.step}>{stepLabel}</div>
      {error && <div className={styles.error}>{error}</div>}

      <div className={styles.rows}>
        <div className={styles.row}>
          <div className={styles.column}>
            <div className={styles.label}>Private key</div>
            <div className={styles.value}>{truncate(privateKey)}</div>
          </div>
          <div className={styles.column}>
            <div className={styles.label}>Public key</div>
            <div className={styles.value}>{truncate(publicKey)}</div>
          </div>
        </div>

        <div className={styles.row}>
          <div className={styles.column}>
            <div className={styles.label}>
              {direction === "sent" ? "Plaintext you sent" : "Plaintext you received"}
            </div>
            <div className={styles.value}>{plaintext}</div>
          </div>
          <div className={styles.column}>
            <div className={styles.label}>Encrypted message</div>
            <div className={styles.value}>{truncate(ciphertext)}</div>
          </div>
          <div className={styles.column}>
            <div className={styles.label}>Decrypted message</div>
            <div className={styles.value}>{decrypted}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EncryptionVisualizer;
