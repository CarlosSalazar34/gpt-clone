import { useContext, useEffect, useRef, useState } from 'react';
import { Alert, Appearance, Dimensions, Keyboard, KeyboardAvoidingView, Linking, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Speech from 'expo-speech';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ConversationThread } from '../components/ConversationThread';
import { ChatImage } from '../components/ChatImage';
import { useColors } from '../constants/colors';
import { useChat } from '../context/DataContext';
import { InputContext } from '../context/InputContext';
import { TopBar } from '../components/TopBar';
import { Entry } from '../components/Entry';
import { Explore, tools, type Tool } from '../components/Explore';
import { History } from '../components/History';
import { Icon, Row, Sheet } from '../components/Controls';
import { StartChat } from '../components/StartChat';
import { useDictation } from '../components/useDictation';

import Animated from 'react-native-reanimated';
import { screenIn, screenOut } from '../components/motion';
import { chatModels, type ChatModel } from '../services/chat';
import type { Tab } from '../components/TabBar';
import { NativeTabs, SheetStack } from '../components/NativeNavigation';
import { pickTextAttachment } from '../services/attachment';
type Panel = 'voice' | 'settings' | 'projects' | 'images' | 'tool' | 'tools' | 'model' | null;
const pinKey = 'gpt-clone.pinned-tool';

export const HomePage = () => {
  const c = useColors();
  const chat = useChat();
  const { message, setMessage, imageMode, setImageMode, clearDraft } = useContext(InputContext)!;
  const [tab, setTab] = useState<Tab>('Inicio');
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [history, setHistory] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [tool, setTool] = useState<Tool>(tools[0]);
  const [pinned, setPinned] = useState<Tool>();
  const [folder, setFolder] = useState('');
  const [folderName, setFolderName] = useState('');
  const [voiceDraft, setVoiceDraft] = useState('');
  const [appearance, setAppearance] = useState<string>('Sistema');
  const voiceSession = useRef(0);
  const homeChat = useRef(chat.active);
  const input = useRef<TextInput>(null);
  const voice = useDictation();
  const explore = tab === 'Explorar';
  const model = chatModels[chat.model];

  useEffect(() => {
    AsyncStorage.multiGet([pinKey, 'gpt-clone.appearance']).then(([[, name], [, theme]]) => {
      setPinned(tools.find(item => item.name === name));
      if (theme === 'Claro' || theme === 'Oscuro') {
        setAppearance(theme); Appearance.setColorScheme(theme === 'Claro' ? 'light' : 'dark');
      }
    }).catch(() => {});
  }, []);

  function dismiss() {
    Keyboard.dismiss(); setFocused(false); voice.cancel();
  }
  function closePanel() {
    voiceSession.current++; voice.cancel(); void Speech.stop(); setPanel(null);
  }
  function switchTab(next: Tab) {
    if (next === tab) return;
    dismiss();
    if (tab === 'Inicio') homeChat.current = chat.active;
    if (next === 'Dot') { chat.openChat('dot'); }
    if (next === 'Inicio' && chat.active === 'dot') { chat.openChat(homeChat.current); }
    setTab(next);
  }
  function selectChat(id?: string, project?: string) {
    dismiss(); setPanel(null); setTab(id === 'dot' ? 'Dot' : 'Inicio');
    if (!id && !chat.messages.length) clearDraft();
    if (id) chat.openChat(id); else chat.startChat(project);
  }
  function openTool(item: Tool) {
    dismiss(); setTool(item); setFolder(''); setFolderName('');
    if (item.name === 'Imágenes') setPanel('images');
    else setPanel(item.name === 'Proyectos' ? 'projects' : 'tool');
  }
  function createImage() {
    closePanel();
    if (explore) setTab(chat.active === 'dot' ? 'Dot' : 'Inicio');
    setImageMode(true);
  }
  function togglePin(item: Tool) {
    const next = pinned?.name === item.name ? undefined : item;
    setPinned(next); void AsyncStorage.setItem(pinKey, next?.name ?? '').catch(() => {});
  }
  function pinMenu(item: Tool) {
    Alert.alert(item.name, undefined, [
      { text: pinned?.name === item.name ? 'Quitar de la barra' : 'Fijar en la barra', onPress: () => togglePin(item) },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  }
  function send() {
    if (!message.trim() || chat.isLoading || !chat.ready) return;
    dismiss(); void chat.send(message, imageMode); clearDraft();
  }
  async function sendVoice() {
    if (!voiceDraft.trim() || chat.isLoading || !chat.ready) return;
    voice.cancel();
    const token = voiceSession.current;
    const reply = await chat.send(voiceDraft); setVoiceDraft('');
    if (reply && token === voiceSession.current) Speech.speak(reply, { language: 'es' });
  }
  const [keyboardVisible, setKeyboardVisible] = useState(Keyboard.isVisible());
  useEffect(() => {
    const shown = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillChangeFrame' : 'keyboardDidShow', e => {
      setKeyboardVisible(e.endCoordinates.height > 0 && e.endCoordinates.screenY < Dimensions.get('screen').height);
    });
    const hidden = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardVisible(false));
    return () => { shown.remove(); hidden.remove(); };
  }, []);

  const sheet = panel && <>
    {panel === 'model' && <Sheet title="Modelo" close={closePanel}>
      <ScrollView>
        {(Object.keys(chatModels) as ChatModel[]).map(id => <Row key={id} icon="chatbubble-outline"
          title={chatModels[id]} selected={chat.model === id} onPress={() => { chat.selectModel(id); closePanel(); }} />)}
        <Text style={[s.description, { color: c.secondary }]}>Se aplicará al próximo mensaje. Las imágenes usan un modelo específico.</Text>
      </ScrollView>
    </Sheet>}
    {panel === 'tools' && <Sheet title="Añadir al mensaje" close={closePanel}>
      <Row icon="image-outline" title="Crear imagen" onPress={createImage} selected={imageMode} />
      <Row icon="document-text-outline" title="Adjuntar un archivo .txt" onPress={async () => {
        const attachment = await pickTextAttachment();
        if (attachment) { setMessage(draft => [draft, attachment].filter(Boolean).join('\n\n')); closePanel(); }
      }} />
    </Sheet>}
    {panel === 'images' && <Sheet title="Imágenes" close={closePanel}>
      <Row icon="add-circle-outline" title="Crear imagen" onPress={createImage} />
      <ScrollView contentContainerStyle={s.gallery}>
        {chat.chats.flatMap(item => item.messages.map(message =>
          message.imageFile && <ChatImage key={message.imageFile} filename={message.imageFile} prompt={message.content} thumbnail />
        ))}
      </ScrollView>
    </Sheet>}
    {panel === 'settings' && <Sheet title="Apariencia" close={closePanel}>
      {(['Sistema', 'Claro', 'Oscuro'] as const).map((name, i) => <Row key={name} icon={(['phone-portrait-outline', 'sunny-outline', 'moon-outline'] as const)[i]}
        title={name} selected={name === appearance} onPress={() => { setAppearance(name);
          Appearance.setColorScheme(name === 'Sistema' ? null : name === 'Claro' ? 'light' : 'dark');
          void AsyncStorage.setItem('gpt-clone.appearance', name).catch(() => {});
        }} />)}
    </Sheet>}
    {panel === 'tool' && <Sheet title={tool.name} close={closePanel}>
      <Text style={[s.description, { color: c.secondary }]}>{tool.description} Esta herramienta requiere la app oficial.</Text>
      <Row icon="open-outline" title="Abrir ChatGPT" onPress={() => void Linking.openURL(tool.name === 'Codex' ? 'https://chatgpt.com/codex' : 'https://chatgpt.com/').catch(() => Alert.alert('No se pudo abrir ChatGPT'))} />
      <Row icon="pin-outline" title={pinned?.name === tool.name ? 'Quitar de la barra' : 'Fijar en la barra'} onPress={() => togglePin(tool)} />
    </Sheet>}
    {panel === 'projects' && <Sheet title={folder || 'Proyectos'} close={closePanel}>
      <ScrollView keyboardShouldPersistTaps="handled">
        {folder ? <>
          <Row icon="arrow-back" title="Todos los proyectos" onPress={() => setFolder('')} />
          <Row icon="create-outline" title="Nuevo chat en el proyecto" onPress={() => selectChat(undefined, folder)} />
          {chat.chats.filter(item => item.project === folder).map(item => <Row key={item.id} icon="chatbubble-outline"
            title={item.messages[0].content} onPress={() => selectChat(item.id)} />)}
        </> : <>
          {chat.projects.map(name => <Row key={name} icon="folder-outline" title={name} onPress={() => setFolder(name)} />)}
          <TextInput placeholder="Nombre del proyecto" accessibilityLabel="Nombre del proyecto" value={folderName} onChangeText={setFolderName}
            style={[s.folderInput, { color: c.text, backgroundColor: c.surface }]} placeholderTextColor={c.muted} />
          <Row icon="add" title="Crear proyecto" onPress={() => { const name = folderName.trim(); if (name && chat.ready) {
            chat.createProject(name); setFolder(name); setFolderName(''); Keyboard.dismiss();
          } }} />
        </>}
      </ScrollView>
    </Sheet>}
    {panel === 'voice' && <Sheet title="Modo de voz" close={closePanel}>
      <Text numberOfLines={3} ellipsizeMode="head" style={[s.description, { color: c.secondary }]}>{voice.listening ? voiceDraft || 'Escuchando…' : chat.isLoading ? 'Esperando respuesta…' :
        voiceDraft || chat.error || 'Toca el micrófono para hablar.'}</Text>
      <Row icon={voice.listening ? 'stop-circle' : 'mic-outline'} title={voice.listening ? 'Terminar dictado' : 'Hablar'}
        onPress={() => { void voice.start(text => setVoiceDraft([voiceDraft.trim(), text].filter(Boolean).join(' '))); }} />
      {!voice.listening && !!voiceDraft.trim() && <Row icon="arrow-up-circle" title="Enviar y escuchar respuesta" onPress={() => void sendVoice()} />}
    </Sheet>}
  </>;

  return <><SheetStack sheet={sheet} close={closePanel} tall={panel === 'projects' || panel === 'images' || panel === 'model'}>
    <NativeTabs tab={tab} setTab={switchTab} pinned={pinned} openTool={openTool} pinMenu={pinMenu} editing={focused} sheetOpen={!!panel}>
    <KeyboardAvoidingView style={[s.fill, { backgroundColor: c.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <SafeAreaView edges={keyboardVisible ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']} style={s.fill}>
      <StatusBar style={c.background === '#FFFFFF' ? 'dark' : 'light'} />
      <TopBar explore={explore} voiceAvailable={voice.available} model={model}
        openModel={() => { dismiss(); setPanel('model'); }}
        openMenu={() => { dismiss(); setHistory(true); }}
        action={() => { dismiss(); setVoiceDraft(''); setPanel(explore ? 'settings' : 'voice'); }} />
      <Animated.View key={explore ? tab : chat.active} entering={screenIn} exiting={screenOut} style={s.fill}>{explore ? <Explore query={query} open={openTool} pin={pinMenu} /> : chat.messages.length ?
        <ConversationThread messages={chat.messages} partial={chat.partial} loading={chat.isLoading} generatingImage={chat.generatingImage}
          error={chat.error} retry={() => void chat.send()} /> :
        tab === 'Dot' ? <View style={s.center}><Icon name="happy-outline" size={42} /><Text style={[s.dotTitle, { color: c.text }]}>Dot</Text></View> :
        <StartChat project={chat.project} imageMode={imageMode} onPick={draft => { setMessage(draft); input.current?.focus(); }} />}</Animated.View>
      <Entry model={model} openMenu={name => { dismiss(); setPanel(name); }} input={input} value={explore ? query : message}
        onChange={value => { voice.cancel(); (explore ? setQuery : setMessage)(value); }} search={explore}
        expanded={focused} setExpanded={setFocused} onSend={send} disabled={!chat.ready} busy={!explore && chat.isLoading}
        imageMode={!explore && imageMode} cancelImage={() => setImageMode(false)}
        listening={voice.listening && !panel} voiceAvailable={voice.available}
        onDictate={() => { const base = explore ? query : message; void voice.start(text =>
          (explore ? setQuery : setMessage)([base.trim(), text].filter(Boolean).join(' '))); }} />
      <View pointerEvents="none" style={{ height: keyboardVisible ? 6 : 4 }} />
    </SafeAreaView>
    </KeyboardAvoidingView>
    </NativeTabs>
  </SheetStack>
  {history && <History close={() => setHistory(false)} select={id => selectChat(id)} newChat={() => selectChat()} />}
  </>;
};

const s = StyleSheet.create({
  fill: { flex: 1 }, center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  dotTitle: { fontSize: 20, fontWeight: '500' },
  description: { fontSize: 16, lineHeight: 23, marginBottom: 12 },
  gallery: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12, paddingTop: 10 },
  folderInput: { minHeight: 44, paddingHorizontal: 14, borderRadius: 13, fontSize: 16 },
});
