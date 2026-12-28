import React, { useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppContext } from "../context/AppContext";

type Props = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  disabled: boolean;
  current?: boolean;
};

export function PasswordField({
  label,
  value,
  onChangeText,
  disabled,
  current,
}: Props) {
  const { theme: t } = useAppContext();
  const [visible, setVisible] = useState(false);
  const action = visible ? "Hide" : "Show";
  return (
    <View style={{ gap: 7 }}>
      <Text style={{ color: t.textSecondary, fontWeight: "600" }}>{label}</Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          borderRadius: 14,
          backgroundColor: t.bgElevated,
          borderColor: t.border,
          borderWidth: 1,
        }}
      >
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          editable={!disabled}
          secureTextEntry={!visible}
          autoComplete={current ? "current-password" : "new-password"}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={320}
          style={{
            flex: 1,
            minWidth: 0,
            padding: 15,
            fontSize: 16,
            color: t.textPrimary,
          }}
        />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={action + " " + label.toLowerCase()}
          disabled={disabled}
          onPress={() => setVisible((v) => !v)}
          style={{
            minHeight: 48,
            paddingHorizontal: 12,
            flexDirection: "row",
            gap: 5,
            alignItems: "center",
          }}
        >
          <Ionicons
            name={visible ? "eye-off-outline" : "eye-outline"}
            size={19}
            color={t.textPrimary}
          />
          <Text
            style={{ color: t.textPrimary, fontWeight: "600", fontSize: 13 }}
          >
            {action}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
