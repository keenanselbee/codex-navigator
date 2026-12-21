'use strict';
const vscode = require('vscode');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

async function until(check, description) {
  const end = Date.now() + 15000;
  while (Date.now() < end) {
    if (await check()) return;
    await new Promise(resolve => setTimeout(resolve, 60));
  }
  throw new Error('Timed out: ' + description);
}

exports.run = async function (context, fixtureVscode) {
  const root = process.env.REPO_COMPANION_TEST_ROOT;
  let companion, companionProvider, companionContext, probeResolve, fixture, selected, fixtureLoaded = false;
  const stateLog=[];
  let hooksReady = process.env.REPO_COMPANION_TEST_PHASE === 'restart';
  const id = i => '00000000-0000-0000-0000-' + String(i).padStart(12, '0');
  try {
    fs.writeFileSync(path.join(process.env.CODEX_HOME, 'session_index.jsonl'), Array.from({ length: 12 }, (_, i) => JSON.stringify({
      id: id(i + 1), thread_name: i === 11 ? '<script>Fixture twelve with a longer title</script>' : 'Fixture chat ' + (i + 1),
      updated_at: new Date(Date.UTC(2026, 8, 12, 12, i)).toISOString(),
    })).join('\n'));
    const activityTranscript=path.join(process.env.CODEX_HOME,'sessions','2026','09','12','rollout-'+id(12)+'.jsonl');
    fs.mkdirSync(path.dirname(activityTranscript),{recursive:true});
    fs.writeFileSync(activityTranscript,JSON.stringify({type:'session_meta',payload:{id:id(12),cwd:root,source:'vscode'}})+'\n');
    // Add test probes to our own view, never to the shipped payload or Codex files.
    const { ChatSidebar } = require('../dist/chat-sidebar');
    const { ChatGoals } = require('../dist/chat-goals');
    const { readRecentConversations } = require('../dist/history');
    let nativeRecent = await readRecentConversations(process.env.CODEX_HOME);
    let releaseMetadata;
    const metadataGate=new Promise(resolve=>{releaseMetadata=resolve;});
    ChatGoals.prototype.readRecency = async function() { await metadataGate; return nativeRecent; };
    const { RuntimeActivity } = require('../dist/activity-runtime');
    const notificationRequests = [];
    const { NotificationDelivery } = require('../dist/notification-delivery');
    NotificationDelivery.prototype.deliver = async request => { notificationRequests.push(request); };
    let fixtureGoal = { status: 'paused', objective: 'Fixture goal <safe text>', tokensUsed: 42, tokenBudget: 100 };
    let goalReads=0, goalWrites=0;
    ChatGoals.prototype.read = async function(ids) { goalReads++; return ids.includes(id(12)) ? { [id(12)]: fixtureGoal } : {}; };
    RuntimeActivity.prototype.changeGoal = async function(threadId, expected) {
      goalWrites++;
      assert.equal(threadId, id(12)); assert.equal(expected.status, fixtureGoal.status);
      fixtureGoal = { ...fixtureGoal, status: expected.status === 'active' ? 'paused' : 'active' }; return fixtureGoal;
    };
    const original = ChatSidebar.prototype.resolveWebviewView;
    ChatSidebar.prototype.resolveWebviewView = function (view) {
      this.activityReady = async () => ({ready:hooksReady,message:''});
      original.call(this, view); companionProvider = this; companion = view; companionContext = this.context;
      const post=view.webview.postMessage.bind(view.webview);view.webview.postMessage=message=>{if(message.type==='state'){stateLog.push({welcome:message.welcome,rows:message.rows.length,setupMessage:message.setupMessage});}return post(message);};
      view.webview.onDidReceiveMessage(message => { if (message.type === 'fixture:probe') probeResolve?.(message); if (message.type === 'fixture:loaded') fixtureLoaded = true; });
      const nonce = /nonce="([a-f0-9]+)"/.exec(view.webview.html)[1];
      view.webview.html = view.webview.html.replace('</body>', `<script nonce="${nonce}">
        let menuContext;
        document.addEventListener('contextmenu', event => {
          const row=event.target.closest('.chat, .repository');
          if(row?.dataset.vscodeContext){menuContext=JSON.parse(row.dataset.vscodeContext);event.preventDefault();}
        },true);
        window.addEventListener('message', event => {
          const m=event.data;
          if(m.type==='fixture:accountProbe') {
            const menu=document.getElementById('accountPage'),bounds=menu.getBoundingClientRect();
            const content=menu.querySelector('.account-content')?.getBoundingClientRect(),
              context=menu.querySelector('.account-context')?.getBoundingClientRect(),
              add=menu.querySelector('.account-add')?.getBoundingClientRect(),
              critical=menu.querySelector('.account-login, .account-problem, .account-progress')?.getBoundingClientRect();
            api.postMessage({type:'fixture:probe',hidden:menu.hidden,display:getComputedStyle(menu).display,text:menu.textContent,
              rows:menu.querySelectorAll('.account-tile:not(.account-add)').length,script:!!menu.querySelector('script'),
              chatHidden:document.getElementById('chatPage').hidden,
              gridColumns:menu.querySelector('.account-grid')?getComputedStyle(menu.querySelector('.account-grid')).gridTemplateColumns.split(' ').length:0,
              selected:!!menu.querySelector('.account-check'),title:menu.querySelector('.account-tile')?.title,
              context:!!menu.querySelector('.account-context'),add:!!menu.querySelector('.account-add'),
              resetButtons:[...menu.querySelectorAll('.account-reset-actions button')].map(n=>n.textContent),
              resetDisabled:menu.querySelector('[data-account-focus="useReset"]')?.disabled,
              resetCredits:menu.querySelectorAll('.account-reset-credit').length,
              resetDatesVisible:!!content&&[...menu.querySelectorAll('.account-reset-credit time')].every(n=>{
                const r=n.getBoundingClientRect(); return r.top>=content.top&&r.bottom<=content.bottom&&r.left>=content.left&&r.right<=content.right;
              }),
              resetActionsVisible:[...menu.querySelectorAll('.account-reset-actions button')].every(n=>{
                const r=n.getBoundingClientRect(); return r.top>=bounds.top&&r.bottom<=bounds.bottom&&r.left>=bounds.left&&r.right<=bounds.right;
              }),
              contextFits:!context||(context.left>=bounds.left&&context.right<=bounds.right+1&&context.top>=bounds.top&&context.bottom<=bounds.bottom+1),
              addVisible:!!add&&!!content&&add.bottom>content.top&&add.top<content.bottom,
              criticalVisible:!!critical&&!!content&&critical.bottom>content.top&&critical.top<content.bottom,
              gridScrollHeight:menu.querySelector('.account-content')?.scrollHeight,
              gridClientHeight:menu.querySelector('.account-content')?.clientHeight,
              accountHeight:menu.querySelector('.account-tile')?.getBoundingClientRect().height,
              pageRect:{left:bounds.left,right:bounds.right,top:bounds.top,bottom:bounds.bottom},
              innerSize:{width:innerWidth,height:innerHeight},
              focus:document.activeElement?.dataset.accountFocus,settingsOpen:!!menu.querySelector('details')?.open,
              problem:!!menu.querySelector('.account-problem'),login:!!menu.querySelector('.account-login'),
              restore:!!menu.querySelector('[data-account-focus="restore"]'),reload:!!menu.querySelector('[data-account-focus="retryReload"]'),
              fits:bounds.left>=0&&bounds.right<=innerWidth+1&&bounds.top>=0&&bounds.bottom<=innerHeight+1,
              horizontalOverflow:menu.scrollWidth>menu.clientWidth+1});
          }
          if(m.type==='fixture:probe') api.postMessage({type:'fixture:probe', licensePresent:!!el('licensePage'),documentFocused:document.hasFocus(),focusVisible:!!document.activeElement?.matches(':focus-visible'), welcome:!el('welcomePage').hidden,setupMessage:el('setupMessage').textContent,skipPresent:!!el('continueWithoutSetup')||!!el('dismissActivityPrompt'),rows:document.querySelectorAll('.chat').length,
            ids:[...document.querySelectorAll('.chat')].map(n=>JSON.parse(n.dataset.vscodeContext).navigatorChatId),pinOrder:[...(document.querySelector('.label-row')?.children || [])].map(n=>n.className),text:document.getElementById('chats').textContent, label:document.querySelector('.label')?.textContent,repositoryPageHidden:document.getElementById('repositoryPage').hidden,repositoryRoots:[...document.querySelectorAll('.repository')].map(n=>n.dataset.root),customMenuPresent:!!document.getElementById('contextMenu'),
            chatTooltips:[...document.querySelectorAll('.chat,.chat .open,.chat .label')].map(n=>n.title),
            colour:document.querySelector('.label')?getComputedStyle(document.querySelector('.label')).color:null,
            starColour:document.querySelector('.star')?getComputedStyle(document.querySelector('.star')).color:null,
            selectionTimes:Object.fromEntries(selectedChats),selectionDelays:Object.fromEntries([...document.querySelectorAll('.chat.selected')].map(n=>[JSON.parse(n.dataset.vscodeContext).navigatorChatId,getComputedStyle(n).animationDelay])),
            selectedCount:document.querySelectorAll('.chat.selected').length,selectedDuration:document.querySelector('.chat.selected')?getComputedStyle(document.querySelector('.chat.selected')).animationDuration:null,
            starCount:document.querySelectorAll('.star[aria-pressed=true]').length,
            starParent:document.querySelector('.star')?.parentElement.className,
            starOpacity:document.querySelector('.star')?getComputedStyle(document.querySelector('.star')).opacity:null,
            pinOpacity:document.querySelector('.pin')?getComputedStyle(document.querySelector('.pin')).opacity:null,
            controlHeights:[...document.querySelectorAll('.chat:first-child .star,.chat:first-child .pin')].map(n=>n.getBoundingClientRect().height),
            spinnerStroke:document.querySelector('.spinner')?getComputedStyle(document.querySelector('.spinner')).borderTopWidth:null,readyDots:document.querySelectorAll('.activity-dot.ready').length,waitingDots:document.querySelectorAll('.activity-dot.waiting').length,
            rowColours:Object.fromEntries([...document.querySelectorAll('.chat')].map(row=>[JSON.parse(row.dataset.vscodeContext).navigatorChatId,getComputedStyle(row.querySelector('.label')).color])),
            activityNotice:el('activityNoticeText').textContent,activityNoticeHidden:el('activityNotice').hidden,
            pickerHidden:document.getElementById('colourPage').hidden,pickerHex:document.getElementById('colour-hex')?.value,
            pickerNative:document.getElementById('colour-native')?.value,pickerDisabled:document.getElementById('colour-apply')?.disabled,
            pickerNoColour:el('colour-native')?.classList.contains('no-colour'),pickerPreview:el('colour-preview')?.style.color,
            paletteCount:document.querySelectorAll('.colour-swatch').length,paletteFooterGap:document.querySelector('.colour-footer')?.getBoundingClientRect().top-el('colour-palette')?.getBoundingClientRect().bottom,pickerTarget:el('colour-target')?.textContent,
            starSize:document.querySelector('.star')?parseFloat(getComputedStyle(document.querySelector('.star')).fontSize):0,
            actions:document.querySelectorAll('.actions').length,spinners:document.querySelectorAll('.spinner').length,
            nameOrder:[...document.querySelector('.name')?.querySelectorAll('.open,.star,.goal,.spinner')||[]].map(item=>item.className),
            goalStatus:document.querySelector('.goal')?.dataset.status,goalTitle:document.querySelector('.goal')?.title,
            questionIndicators:[...document.querySelectorAll('.question-indicator')].map(n=>({label:n.getAttribute('aria-label'),spinning:!!n.querySelector('.spinner'),markAnimation:getComputedStyle(n.querySelector('.question-mark')).animationName,ringAnimation:getComputedStyle(n.firstElementChild).animationName})),
            spinnerWidth:document.querySelector('.spinner')?parseFloat(getComputedStyle(document.querySelector('.spinner')).width):0,
            iconCentres:[...document.querySelector('.indicators')?.children||[]].map(item=>{const r=item.getBoundingClientRect();return r.top+r.height/2;}),
            separators:[...document.querySelectorAll('.separator-right')].map(item=>({width:getComputedStyle(item,'::after').width,pointer:getComputedStyle(item,'::after').pointerEvents})),
            ids:[...document.querySelectorAll('.chat')].map(item=>JSON.parse(item.dataset.vscodeContext).navigatorChatId),
            fits:[...document.querySelectorAll('.chat')].every(item=>{const r=item.getBoundingClientRect(),v=document.getElementById('viewport').getBoundingClientRect();return r.bottom<=v.bottom+0.5&&r.right<=v.right+0.5&&r.left>=v.left-0.5;}),
            rowHeight:document.querySelector('.chat')?.getBoundingClientRect().height,gridHeight:document.getElementById('chats').getBoundingClientRect().height,
            scrollHeight:document.getElementById('viewport').scrollHeight,viewportHeight:document.getElementById('viewport').clientHeight,
            overflow:getComputedStyle(document.getElementById('viewport')).overflowY,more:!!document.getElementById('more'),
            titleHeight:document.querySelector('.title')?.getBoundingClientRect().height,titleLineHeight:parseFloat(getComputedStyle(document.querySelector('.title')||document.body).lineHeight),
            titleOverflow: getComputedStyle(document.querySelector('.title')||document.body).textOverflow,
            titleTruncated: document.querySelector('.title')?.scrollWidth > document.querySelector('.title')?.clientWidth,
            positions:[...document.querySelectorAll('.chat')].map(item=>{const r=item.getBoundingClientRect();return {left:r.left,top:r.top};}),
            message:document.getElementById('message').textContent,dots:document.querySelectorAll('.activity-dot').length, stars:document.querySelector('.star')?.textContent,
            layout:document.body.dataset.layout, columns:getComputedStyle(document.getElementById('chats')).gridTemplateColumns.split(' ').length,
            focus:document.activeElement?.dataset.focus, searchHidden:document.getElementById('searchBox').hidden,menuContext});
          if(m.type==='fixture:labelSize') {
            const row=document.querySelector('.chat'),label=row.querySelector('.label');
            const before=row.getBoundingClientRect().height,original=label.textContent,hover=label.title;
            label.textContent='Context Suite - Context Suite - Private repository with a very long label';
            const after=row.getBoundingClientRect().height,style=getComputedStyle(label),bounds=row.getBoundingClientRect();
            const controls=[...row.querySelectorAll('.star,.pin')].every(n=>n.getBoundingClientRect().right<=bounds.right);
            api.postMessage({type:'fixture:probe',before,after,controls,hoverMatches:hover===original,nowrap:style.whiteSpace,ellipsis:style.textOverflow,truncated:label.scrollWidth>label.clientWidth});
            label.textContent=original;
          }
          if(m.type==='fixture:orderEnter') document.body.dispatchEvent(new Event('pointerenter'));
          if(m.type==='fixture:orderProbe') {
            const original=rows; const before=[...document.querySelectorAll('.chat')].map(item=>JSON.parse(item.dataset.vscodeContext).navigatorChatId);
            document.activeElement?.blur();document.body.dispatchEvent(new Event('pointerleave'));
            document.body.dispatchEvent(new Event('pointerenter'));
            rows=[...rows].reverse();render();
            const ids=()=>[...document.querySelectorAll('.chat')].map(item=>JSON.parse(item.dataset.vscodeContext).navigatorChatId);
            const inside=ids();
            document.getElementById('chats').dispatchEvent(new Event('pointerleave'));
            window.dispatchEvent(new Event('blur'));render();
            const padding=ids();
            document.body.dispatchEvent(new Event('pointerleave'));
            const outside=ids();rows=original;render();
            api.postMessage({type:'fixture:probe',before,inside,padding,outside});
          }
          if(m.type==='fixture:input'){const input=document.querySelector(m.selector);input.value=m.value;input.dispatchEvent(new Event('input'));}
          if(m.type==='fixture:click') document.querySelector(m.selector)?.click();
          if(m.type==='fixture:menu') document.querySelector(m.selector)?.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));
          if(m.type==='fixture:key') document.querySelector(m.selector)?.dispatchEvent(new KeyboardEvent('keydown',{key:m.key,shiftKey:!!m.shiftKey,bubbles:true,cancelable:true}));
          if(m.type==='fixture:size'){document.body.style.width=m.width+'px';document.body.style.height=m.height+'px';resize();}
          if(m.type==='fixture:resetSize'){document.body.style.width='';document.body.style.height='';resize();}
          if(m.type==='fixture:font') document.body.style.fontSize=m.size+'px';
          if(m.type==='fixture:focus') document.querySelector(m.selector)?.focus({focusVisible:true});
          if(m.type==='fixture:mouseFocus') document.querySelector(m.selector)?.focus({focusVisible:false});
          if(m.type==='fixture:mouseClick') document.querySelector(m.selector)?.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
          if(m.type==='fixture:leave'){document.activeElement?.blur();document.body.dispatchEvent(new Event('pointerleave'));}
          if(m.type==='fixture:search'){document.getElementById('search').value=m.value;document.getElementById('search').dispatchEvent(new Event('input'));}
        });api.postMessage({type:'fixture:loaded'});</script></body>`);
    };
    context.subscriptions.push(vscode.window.registerWebviewViewProvider('codexNavigator.testSidebar', {
      resolveWebviewView(view) { fixture = view; view.webview.html = '<html><body>Unpatched conversation fixture</body></html>'; },
    }), fixtureVscode.window.registerUriHandler({
      async handleUri(uri) {
        selected = uri;
        await vscode.commands.executeCommand('codexNavigator.testSidebar.focus');
        fixture.webview.html = '<html><body>Selected ' + uri.path + '</body></html>';
      },
    }));
    await vscode.workspace.getConfiguration('extensions').update('confirmedUriHandlerExtensionIds', ['openai.chatgpt'], vscode.ConfigurationTarget.Global);
    const git = (await vscode.extensions.getExtension('vscode.git').activate()).getAPI(1);
    await git.openRepository(vscode.Uri.file(path.join(root,'parent')));
    await git.openRepository(vscode.Uri.file(path.join(root,'parent','private')));
    await until(()=>git.repositories.length===2,'multi-repo workspace');
    const extension = vscode.extensions.getExtension('keenanselbee.codex-navigator');
    await extension.activate();
    // Probe the real editor webview in the isolated profile, including a restart.
    const { Dashboard } = require('../dist/dashboard');
    const originalShow = Dashboard.prototype.show;
    let panel, dashboardResult;
    Dashboard.prototype.show = async function () {
      await originalShow.call(this);
      panel = this.panel;
      const view = panel.webview;
      view.onDidReceiveMessage(m => { if (m.type === 'fixture:dashboard') dashboardResult = m; });
      const nonce = /nonce="([a-f0-9]+)"/.exec(view.html)[1];
      view.html = view.html.replace('</body>', `<script nonce="${nonce}">
        const initialRun = ${process.env.REPO_COMPANION_TEST_PHASE === 'initial'};
        // Repository order follows chat activity and can change across restart.
        const noteRepo = ${JSON.stringify(require('../dist/dashboard-data').folderKey(path.join(root, 'parent')))};
        let submitted = false, fileViews;
        window.addEventListener('message', ({data}) => {
          if (data.type === 'tabs' && data.id !== noteRepo) send('select', {id: noteRepo});
          if (data.type === 'data' && data.id === noteRepo && !submitted) {
            const box = document.querySelector('#todos textarea');
            if (!box) return;
            submitted = true;
            const picker = document.getElementById('viewPicker');
            if (initialRun) {
              const desk = document.getElementById('desk'), tabs = document.querySelector('#filebar .tabs');
              const visible = element => getComputedStyle(element).display !== 'none';
              const original = desk.style.cssText;
              desk.style.maxWidth = 'none';
              desk.style.width = '360px';
              const narrow = visible(picker) && !visible(tabs) && picker.clientWidth >= 70;
              const gallery = document.getElementById('viewGallery');
              const pick = mode => {
                picker.click();
                const button = gallery.querySelector('[data-choice="' + mode + '"]');
                if (!button || !gallery.matches(':popover-open')) return false;
                button.click();
                return picker.value === mode && !gallery.matches(':popover-open');
              };
              const picked = pick('size');
              desk.style.width = '1020px';
              const wide = visible(picker) && visible(tabs);
              const synced = picked && tabs.querySelector('[data-view="size"]').getAttribute('aria-pressed') === 'true';
              const sample = [['src/example.ts', 235, '2026-01-01', 'e'], ['doc.txt', 20, '', '']];
              const savedModel = project().model, savedHistory = recentChanges;
              recentChanges = [['e', '2026-01-01', 'Example', ['src/example.ts']]];
              project().model = createFileModel(sample, recentChanges);
              const marks = { flow: '.file', compact: '.ticks', matrix: '.matrixHeading', structure: '.boxNode',
                treemap: '.tile', skyline: '.tower', sunburst: '.wheel path' };
              const drawn = Object.entries(marks).every(([mode, selector]) => {
                if (!pick(mode)) return false;
                const mark = document.querySelector('#results ' + selector);
                const bounds = mark?.getBoundingClientRect();
                return bounds && bounds.width > 0 && bounds.height > 0;
              });
              const arc = document.querySelector('.wheel path[data-act="scope:src/"]');
              arc?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
              const drilled = fileScope === 'src/' && !document.getElementById('fileCrumbs').hidden;
              focusDirectory('');
              document.getElementById('timeToggle').click();
              document.getElementById('earlier').click();
              const rewind = document.getElementById('timeCaption').textContent.includes('Example');
              document.getElementById('timeToggle').click();
              document.getElementById('expandFiles').click();
              const expanded = !visible(document.getElementById('activity'));
              document.getElementById('expandFiles').click();
              receiveDisk({ at: Date.now(), groups: [['cache', '.bin', 1, 512]], skipped: 0 }, [['cache/blob.bin', 512]]);
              document.getElementById('useDisk').click();
              const disk = pick('size') && gallery.querySelectorAll('[data-choice]').length === 6 &&
                document.querySelector('#results [data-act="file:cache/blob.bin"]') !== null &&
                document.getElementById('timeToggle').hidden && !document.getElementById('age').textContent;
              document.getElementById('useTracked').click();
              project().model = savedModel;
              recentChanges = savedHistory;
              tabs.querySelector('[data-view="tree"]').click();
              fileViews = { narrow, wide, synced, drawn, drilled, rewind, expanded, disk, selected: picker.value };
              desk.style.cssText = original;
              // The isolated host can start too narrow to display all three dividers.
              send('layout', { sizes: { history: 0.45, activity: 0.35, todo: 0.25 } });
              const canvas = document.createElement('canvas');
              canvas.width = 17; canvas.height = 9;
              canvas.toBlob(blob => {
                const clipboardData = new DataTransfer();
                clipboardData.items.add(new File([blob], 'note.png', {type: 'image/png'}));
                box.dispatchEvent(new ClipboardEvent('paste', {clipboardData, cancelable: true}));
              });
              for (const value of ['Fixture', 'Fixture no', 'Fixture note']) {
                box.value = value;
                box.dispatchEvent(new Event('input'));
              }
            } else {
              const splits = ['history', 'activity', 'todo'].map(name => {
                const bar = document.getElementById(name + 'Split');
                return bar.parentElement.style.getPropertyValue('--' + name);
              });
              const ready = () => {
                const image = document.querySelector('#todos .attachment img');
                if (!image) return;
                observer.disconnect();
                image.loading = 'eager';
                image.decode().then(() => send('fixture:dashboard', { text: box.value, splits, fileView: picker.value,
                  width: image.naturalWidth, height: image.naturalHeight,
                  reserved: document.getElementById('overlap').textContent.includes('Folder reserved by') }));
              };
              const observer = new MutationObserver(ready);
              observer.observe(document.getElementById('todos'), { childList: true, subtree: true });
              ready();
            }
          }
          if (data.type === 'saved' && initialRun && data.edit === 4) send('fixture:dashboard', { saved: data.saved, fileViews });
        });
      </script></body>`);
    };
    try {
      await vscode.commands.executeCommand('codexNavigator.dashboard');
      await until(() => dashboardResult, 'dashboard rendered and notes accessible');
      if (process.env.REPO_COMPANION_TEST_PHASE === 'initial') {
        assert.equal(dashboardResult.saved, true);
        assert.deepEqual(dashboardResult.fileViews, { narrow: true, wide: true, synced: true,
          drawn: true, drilled: true, rewind: true, expanded: true, disk: true, selected: 'tree' });
      } else {
        assert.equal(dashboardResult.fileView, 'tree', 'restore repository file view on restart');
        assert.equal(dashboardResult.text, 'Fixture note');
        assert.equal(dashboardResult.reserved, true, 'reservation survives a full host restart');
        const home = process.env.CODEX_HOME;
        const { coordinate } = require(path.join(home, 'codex-navigator', 'work-reservation.js'));
        await assert.rejects(coordinate(['reserve', path.join(root, 'parent')], home, id(2), path.join(root, 'parent')), /Another chat reserved/);
        assert.equal(dashboardResult.width, 17);
        assert.equal(dashboardResult.height, 9);
        for (const [i, percent] of [45, 35, 25].entries()) {
          assert.ok(dashboardResult.splits[i].includes(percent + '%'), 'dashboard restores the saved split after restart');
        }
      }
    } finally { Dashboard.prototype.show = originalShow; panel?.dispose(); }
    const migratedHighlights = vscode.workspace.getConfiguration('codexNavigator');
    assert.equal(migratedHighlights.inspect('highlightOnlyLastViewedChat').workspaceValue, undefined, 'old workspace highlight switch removed');
    assert.equal(migratedHighlights.inspect('highlightMode').workspaceValue, 'recent', 'workspace highlight choice migrated');
    await vscode.commands.executeCommand('codexNavigator.chats.focus');
    await until(() => companion?.visible && fixtureLoaded, 'owned sidebar visible and test script loaded');
    assert.equal((await vscode.commands.getCommands(true)).includes('codexNavigator.bridge.setAssignments'), false, 'no Codex patch bridge');
    const probe = async () => {
      const result = new Promise(resolve => { probeResolve = resolve; });
      await companion.webview.postMessage({ type: 'fixture:probe' });
      return Promise.race([result, new Promise((_, reject) => setTimeout(() => reject(new Error('Probe timeout')), 2000))]);
    };
    let notificationConfig = vscode.workspace.getConfiguration('codexNavigator');
    if (process.env.REPO_COMPANION_TEST_PHASE === 'initial') {
      assert.equal(notificationConfig.inspect('responseFinishedSound').globalValue, 'off', 'legacy sound preference migrates');
      assert.equal(notificationConfig.inspect('questionSound').globalValue, 'off');
      assert.equal(notificationConfig.inspect('responseFinishedNotification').globalValue, 'always', 'legacy focus preference migrates');
      assert.equal(notificationConfig.inspect('questionNotification').globalValue, 'always');
      assert.equal(notificationConfig.get('notificationSounds'), undefined, 'old switches removed after migration');
      for (const key of ['responseFinishedSound','responseFinishedNotification','questionSound','questionNotification']) await notificationConfig.update(key,undefined,vscode.ConfigurationTarget.Global);
      notificationConfig = vscode.workspace.getConfiguration('codexNavigator');
    }
    assert.equal(notificationConfig.get('responseFinishedSound'),'always');
    assert.equal(notificationConfig.get('responseFinishedNotification'),'whenUnfocused');
    assert.equal(notificationConfig.get('questionSound'),'always');
    assert.equal(notificationConfig.get('questionNotification'),'always');
    assert.equal(notificationConfig.get('notificationVolume'),50);
    const { AccountStore } = require('../dist/account-store');
    const accountTestHome = path.join(root, 'synthetic-account-storage-home');
    const accountStore = new AccountStore(companionContext.globalStorageUri.fsPath, accountTestHome, companionContext.secrets);
    const syntheticToken = 'header.' + Buffer.from(JSON.stringify({ sub: 'navigator-integration', email: 'fixture@example.invalid' })).toString('base64url') + '.signature';
    const syntheticAuth = JSON.stringify({ auth_mode: 'chatgpt', tokens: { id_token: syntheticToken, access_token: 'synthetic-access', refresh_token: 'synthetic-refresh', account_id: 'fixture-workspace' } });
    if (process.env.REPO_COMPANION_TEST_PHASE === 'restart') {
      assert.equal(accountStore.enabled, true, 'account consent survives a real host restart');
      const savedAccounts = accountStore.list();
      assert.equal(savedAccounts.length, 1);
      assert.equal(await accountStore.load(savedAccounts[0].id), syntheticAuth, 'actual VS Code SecretStorage retains the complete synthetic account after restart');
      await accountStore.forgetAll();
      assert.equal(accountStore.enabled, false); assert.equal(accountStore.list().length, 0);
    } else {
      assert.equal(accountStore.enabled, false);
      await accountStore.enable(); await accountStore.capture(syntheticAuth);
      assert.equal(accountStore.list().length, 1);
    }
    accountStore.dispose();
    const checkAccountMenu = () => require('./account-menu-integration.cjs').run({ vscode, companion, provider: companionProvider,
      probe: async () => { const result=new Promise(resolve=>{probeResolve=resolve;}); await companion.webview.postMessage({type:'fixture:accountProbe'}); return result; }, until });
    if (process.env.REPO_COMPANION_TEST_PHASE === 'restart') {
      await checkAccountMenu();
      assert.equal(vscode.workspace.getConfiguration('codexNavigator').get('chatLayout'), 'columns', 'layout setting survives a full host restart');
      await companion.webview.postMessage({ type: 'fixture:size', width: 780, height: 600 });
      await until(async () => (await probe()).layout === 'columns', 'forced columns restored in a tall view after restart');
      const expected = fs.readFileSync(path.join(root, 'legacy-license-record.txt'), 'utf8');
      assert.equal(await companionContext.secrets.get('license.production.v1'), expected, 'restart preserves the unused legacy record');
      await until(async()=>{const p=await probe();return !p.licensePresent&&p.rows>0;}, 'restart restores the free chat view');
      companionProvider.activityReady=async()=>({ready:false,transient:true,message:'Temporary hook check outage'});
      await companionProvider.refresh();
      assert.equal((await probe()).welcome,false,'chats stay visible during a restart outage');
      companionProvider.activityReady=async()=>({ready:true,message:'Fixture hooks verified'});
      const restoredColours=(await probe()).rowColours;
      assert.equal(restoredColours[id(11)],'rgb(255, 0, 0)','chat-only override survives restart');
      assert.equal(restoredColours[id(12)],'rgb(102, 85, 255)','shared label colour survives restart');
      releaseMetadata();
      const secondary = path.join(root, 'test-secondary.code-workspace');
      const originLink = await require('../dist/chat-sidebar').externalChatLink(id(12));
      selected = undefined;
      fs.writeFileSync(path.join(root, 'notification-origin-link.json'), JSON.stringify({ uri: originLink }));
      fs.copyFileSync(path.join(root, 'test.code-workspace'), secondary);
      await vscode.commands.executeCommand('vscode.openFolder', vscode.Uri.file(secondary), { forceNewWindow: true });
      const windowMarker = name => path.join(root, 'free-window-' + name + '.json');
      const windowReached = name => {
        if (fs.existsSync(windowMarker('failed'))) throw new Error(fs.readFileSync(windowMarker('failed'), 'utf8'));
        return fs.existsSync(windowMarker(name));
      };
      await until(() => windowReached('ready'), 'second real VS Code window shares the installation');
      await until(() => {
        if (fs.existsSync(windowMarker('wrong-notification-window'))) throw new Error('Notification opened in the secondary window');
        return selected?.path === '/local/' + id(12);
      }, 'external notification link from second window returns to originating chat window');
      const profileNames = companionProvider.profiles.get('chatNames.v1', {});
      fs.writeFileSync(windowMarker('profile-start'), '{}');
      profileNames[id(90)] = 'First window edit';
      await companionProvider.profiles.update('chatNames.v1', profileNames);
      await until(() => windowReached('profile-edited'), 'second window writes independent organisation');
      const mergedNames = companionProvider.profiles.get('chatNames.v1');
      assert.equal(mergedNames[id(90)], 'First window edit');
      assert.equal(mergedNames[id(91)], 'Second window edit');

      fs.writeFileSync(windowMarker('verify-free'), '{}');
      await until(() => windowReached('passed'), 'second window remains free with a malformed legacy licence record');
      fs.writeFileSync(path.join(root, 'result-restart.json'), JSON.stringify({ phase:'restart', passed:true, vscode:vscode.version,
        verified:['dashboard restores the selected repository file view', 'account menu opens from toolbar after restart with keyboard controls and escaped metadata', 'saved synthetic account survives real VS Code SecretStorage process restart and can be forgotten', 'unused legacy licence record survives real VS Code process restart', 'startup chat view restored before live metadata', 'second real window remains free despite malformed legacy licence state', 'new workspace shares Default labels and saved chats', 'two real windows merge independent organisation edits'],
        notificationClick: 'External CLI activation from a second window reached the originating window and exact chat URI.',
        scope:'Same isolated local profile after full host exit. No uninstall/reinstall or provider requests.' }, null, 2));
      return;
    }
    await until(async()=>{const p=await probe();return !p.welcome&&p.rows>0;}, 'saved chats appear without setup');
    assert.equal((await probe()).licensePresent,false,'no licence screen exists');
    assert.equal(await companionContext.secrets.get('license.production.v1'),undefined,'free startup creates no trial record');
    assert.equal((await vscode.commands.getCommands(true)).includes('codexNavigator.license'),false,'no licence command exists');
    await checkAccountMenu();
    await companion.webview.postMessage({type:'fixture:size',width:320,height:100});
    assert.ok((await probe()).rows>0,'missing hooks leave saved chats accessible');
    assert.equal((await probe()).skipPresent,false,'no setup bypass needed');
    await companionContext.globalState.update('navigatorWelcome.v1',true);
    await companionContext.globalState.update('activityPrompt.dismissed',true);
    await companionProvider.refresh();
    assert.equal((await probe()).welcome,false,'old dismissals have no effect on browsing');
    hooksReady=true; await companionProvider.refresh();
    await until(async()=>!(await probe()).welcome,'hook readiness keeps chats visible');
    try { await until(async () => {const p=await probe();return p.rows>0&&p.rows<8&&p.fits;}, 'only complete chats in a small view'); }
    catch(error) { throw new Error(error.message+' '+JSON.stringify({probe:await probe(),storedWelcome:companionContext.globalState.get('navigatorWelcome.v1'),stateLog:stateLog.slice(-15)})); }
    assert.ok((await probe()).text.includes('Fixture'),'local chat index renders before metadata or any Codex chat is opened');
    const tooltipConfig=vscode.workspace.getConfiguration('codexNavigator');
    assert.equal(tooltipConfig.get('showChatTooltips'),false,'chat hover details default off');
    assert.ok((await probe()).chatTooltips.every(title=>title===''),'no chat hover text by default');
    await tooltipConfig.update('showChatTooltips',true,vscode.ConfigurationTarget.Global);
    await until(async()=>(await probe()).chatTooltips.some(Boolean),'enabling chat tooltips updates the view');
    await tooltipConfig.update('showChatTooltips',false,vscode.ConfigurationTarget.Global);
    await until(async()=>(await probe()).chatTooltips.every(title=>title===''),'disabling chat tooltips clears hover text');
    await tooltipConfig.update('showChatTooltips',true,vscode.ConfigurationTarget.Global);
    await until(async()=>(await probe()).chatTooltips.some(Boolean),'restore optional hover details for layout checks');
    releaseMetadata();
    assert.equal((await probe()).more,false,'no Show more control');
    assert.equal((await probe()).overflow,'clip','no scroll container');
    await companion.webview.postMessage({type:'fixture:size',width:780,height:400});
    await until(async () => (await probe()).layout === 'list', 'tall list');
    await vscode.commands.executeCommand('codexNavigator.chats.focus');
    await until(async () => (await probe()).documentFocused, 'isolated webview is focused before keyboard checks');
    await companion.webview.postMessage({type:'fixture:focus',selector:'.chat .open'});
    const firstFocus=(await probe()).focus;
    await companion.webview.postMessage({type:'fixture:size',width:780,height:240});
    await until(async () => {const p=await probe();return p.layout==='columns'&&p.columns===3;}, 'medium height columns');
    const resizedFocus=await probe();
    assert.equal(resizedFocus.focus,firstFocus,'resize preserves keyboard target '+JSON.stringify({documentFocused:resizedFocus.documentFocused,focusVisible:resizedFocus.focusVisible}));
    await companion.webview.postMessage({type:'fixture:size',width:780,height:100});
    await until(async () => {const p=await probe();return p.layout==='compact'&&p.columns===4;}, 'short compact grid');
    await companion.webview.postMessage({type:'fixture:size',width:700,height:185});
    await until(async () => {const p=await probe();return p.columns===3&&p.rows>=9&&p.fits;}, 'three columns near threshold with complete entries');
    const restoredRowCount=(await probe()).rows;
    fixtureLoaded=false;
    companion.webview.html += '\n<!-- reload layout persistence fixture -->';
    await until(()=>fixtureLoaded,'webview reload preserves its saved state');
    await companion.webview.postMessage({type:'fixture:size',width:700,height:500});
    await companion.webview.postMessage({type:'fixture:size',width:700,height:185});
    await until(async () => {const p=await probe();return p.columns===3&&p.rows===restoredRowCount&&p.fits;}, 'column and fitted row counts restored after webview reload');
    const layoutConfig = vscode.workspace.getConfiguration('codexNavigator');
    assert.equal(layoutConfig.get('chatLayout'), 'auto', 'layout defaults to Auto');
    const layoutUi = require.cache[require.resolve('../dist/extension')].require('vscode');
    const layoutPicker = layoutUi.window.showQuickPick;
    const manifest = require('../package.json');
    assert.ok(manifest.contributes.menus['codexNavigator.navigatorMenu'].some(item => item.command === 'codexNavigator.chooseChatLayout'));
    try {
      for (const selected of ['columns', 'list', 'compact']) {
        layoutUi.window.showQuickPick = async choices => choices.find(choice => choice.value === selected);
        await vscode.commands.executeCommand('codexNavigator.chooseChatLayout');
        await until(async () => (await probe()).layout === selected, 'layout command updates unchanged dimensions');
        assert.equal(vscode.workspace.getConfiguration('codexNavigator').inspect('chatLayout').globalValue, selected);
        for (const [width, height] of [[780, 100], [780, 600], [210, 240]]) {
          await companion.webview.postMessage({ type: 'fixture:size', width, height });
          await until(async () => { const p = await probe(); return p.layout === selected && p.fits && (width !== 210 || p.columns === 1); }, 'fixed ' + selected + ' fits ' + width + 'x' + height);
        }
      }
      layoutUi.window.showQuickPick = async () => undefined;
      await vscode.commands.executeCommand('codexNavigator.chooseChatLayout');
      assert.equal(vscode.workspace.getConfiguration('codexNavigator').get('chatLayout'), 'compact', 'cancelling leaves the setting unchanged');
      await layoutConfig.update('chatLayout', 'list', vscode.ConfigurationTarget.Workspace);
      layoutUi.window.showQuickPick = async choices => choices.find(choice => choice.value === 'columns');
      await vscode.commands.executeCommand('codexNavigator.chooseChatLayout');
      assert.equal(vscode.workspace.getConfiguration('codexNavigator').inspect('chatLayout').workspaceValue, 'columns', 'menu updates an existing workspace override');
      await layoutConfig.update('chatLayout', undefined, vscode.ConfigurationTarget.Workspace);
      layoutUi.window.showQuickPick = async choices => choices.find(choice => choice.value === 'auto');
      await vscode.commands.executeCommand('codexNavigator.chooseChatLayout');
      await companion.webview.postMessage({ type: 'fixture:size', width: 780, height: 400 });
      await until(async () => (await probe()).layout === 'list', 'Auto resumes height selection');
    } finally { layoutUi.window.showQuickPick = layoutPicker; }
    await companion.webview.postMessage({type:'fixture:size',width:320,height:100});
    await until(async () => (await probe()).columns===1,'narrow width prevents squeezed columns');
    for(const width of [210,280,350]) {
      await companion.webview.postMessage({type:'fixture:size',width,height:180});
      await until(async () => (await probe()).fits,'single-line entries fit at '+width);
      const p=await probe(); assert.ok(p.scrollHeight<=p.viewportHeight+1,'no clipped lower row');
      assert.ok(p.titleHeight>0&&p.titleHeight<=p.titleLineHeight+1,'title stays on one line at '+width);
      assert.equal(p.titleOverflow,'ellipsis','overflowing titles use an ellipsis');
      if(width===210) assert.ok(p.titleTruncated,'long title is truncated in a narrow view');
    }
    await companion.webview.postMessage({type:'fixture:font',size:24});
    await until(async () => {const p=await probe();return p.fits&&p.rows>0&&p.scrollHeight<=p.viewportHeight+1;},'large text refits without scrolling');
    await companion.webview.postMessage({type:'fixture:font',size:13});
    await companion.webview.postMessage({type:'fixture:size',width:1100,height:600});
    await until(async () => (await probe()).rows===12,'more than eight chats when space permits');
    const positions=(await probe()).positions;
    assert.equal(positions[0].top,positions[1].top,'first two chats share top row');
    assert.ok(positions[1].left>positions[0].left&&positions[2].top>positions[1].top,'left to right then down');
    await vscode.commands.executeCommand('codexNavigator.searchChats');
    await until(async () => !(await probe()).searchHidden,'native title search command');
    await companion.webview.postMessage({type:'fixture:click',selector:'#closeSearch'});
    assert.ok((await probe()).text.includes('<script>Fixture twelve with a longer title</script>'), 'titles render as text');
    const {repositoryColourKey}=require('../dist/colours');
    await until(()=>Object.keys(companionContext.globalState.get('automaticRepositoryColours.v1',{})).length===2,'automatic colours assigned to both repositories');
    const automatic=companionContext.globalState.get('automaticRepositoryColours.v1',{});
    assert.equal(new Set(Object.values(automatic)).size,2,'distinct automatic colours');
    const defaultTarget=vscode.Uri.from({scheme:'openai-codex',authority:'route',path:'/local/'+id(11)});
    await vscode.commands.executeCommand('codexNavigator.assignRepository',defaultTarget,vscode.Uri.file(path.join(root,'parent')));
    assert.equal(companionProvider.profiles.get('repositoryModes.v1')['local/'+id(11)],'auto','multi-repo selections default to Auto');
    assert.deepEqual(companionContext.globalState.get('automaticRepositoryColours.v1'),automatic,'assigning a chat does not reshuffle colours');
    const noColourPick=companionProvider.pickColour({title:'Repository fixture',resetLabel:'Automatic',allowNone:true,initialNone:true,recent:[],repositories:Object.values(automatic)});
    await until(async()=>(await probe()).pickerHidden===false,'repository colour picker');
    await companion.webview.postMessage({type:'fixture:click',selector:'#colour-none'});
    await companion.webview.postMessage({type:'fixture:click',selector:'#colour-apply'});
    assert.equal(await noColourPick,'none','No colour is explicit, distinct from Automatic');
    const autoPick=companionProvider.pickColour({title:'Repository fixture',resetLabel:'Automatic',allowNone:true,initialNone:true,recent:[],repositories:[]});
    await until(async()=>(await probe()).pickerHidden===false,'reset repository colour picker');
    await companion.webview.postMessage({type:'fixture:click',selector:'#colour-reset'});
    assert.equal((await probe()).pickerNoColour,true,'automatic without a repository does not display the blue input fallback');
    assert.equal((await probe()).pickerPreview,'','automatic without a repository previews the default text colour');
    await companion.webview.postMessage({type:'fixture:click',selector:'#colour-apply'});
    assert.equal(await autoPick,null,'Automatic clears the override');
    const orderResult=new Promise(resolve=>{probeResolve=resolve;});
    await companion.webview.postMessage({type:'fixture:orderProbe'});
    const order=await orderResult;
    assert.deepEqual(order.inside,order.before,'updates do not reorder while inside Navigator');
    assert.deepEqual(order.padding,order.before,'leaving the chat grid or losing focus does not release the panel hold');
    assert.notDeepEqual(order.outside,order.before,'leaving Navigator releases the latest order');
    const target = vscode.Uri.from({ scheme: 'openai-codex', authority: 'route', path: '/local/' + id(12) });
    await vscode.commands.executeCommand('codexNavigator.setCustomLabel', target, 'Coloured project');
    await vscode.workspace.getConfiguration('codexNavigator').update('repositoryColours', { [path.join(root, 'parent')]: '#FF0000' }, vscode.ConfigurationTarget.Global);
    await vscode.commands.executeCommand('codexNavigator.assignRepository', target, vscode.Uri.file(path.join(root, 'parent')));
    await until(async () => (await probe()).colour === 'rgb(255, 0, 0)', 'coloured label text without a patch');
    assert.equal((await probe()).label,'Coloured project','repository choice preserves custom label text');
    assert.equal((await probe()).dots, 0);
    assert.equal((await probe()).actions, 0, 'no ellipsis button');
    assert.equal((await probe()).starCount,0,'unstarred chats have no filled star');
    assert.equal((await probe()).starParent,'label-row','star follows the repository label');
    assert.equal((await vscode.commands.getCommands(true)).includes('codexNavigator.sidebar.star'),false,'sidebar context star removed');
    await companion.webview.postMessage({type:'fixture:focus',selector:'.chat .star'});
    await until(async ()=>(await probe()).starOpacity==='1','keyboard focus reveals outline');
    assert.equal((await probe()).stars,'\u2606','unstarred outline');
    await companion.webview.postMessage({type:'fixture:click',selector:'.chat .star'});
    await until(async () => (await probe()).starCount===1,'inline outline stars a chat');
    assert.equal((await probe()).starColour, 'rgb(255, 0, 0)', 'star inherits chat colour');
    assert.equal((await probe()).starSize, 20, 'larger star');
    assert.deepEqual((await probe()).controlHeights,[18,18],'star and pin hit areas have equal height');
    await companion.webview.postMessage({ type: 'fixture:click', selector: '.chat .star' });
    await until(async () => (await probe()).starCount === 0, 'unstar restores outline');
    await companion.webview.postMessage({type:'fixture:click',selector:'.chat .star'});
    await until(async () => (await probe()).starCount === 1, 'star restored inline');
    await companion.webview.postMessage({type:'fixture:mouseFocus',selector:'.chat .star'});
    await companion.webview.postMessage({type:'fixture:mouseClick',selector:'.chat .star'});
    await until(async()=>(await probe()).starCount===0,'mouse click updates star');
    await until(async()=>(await probe()).pinOpacity==='0','mouse focus does not leave the empty pin visible');
    await companion.webview.postMessage({type:'fixture:click',selector:'.chat .star'});
    await until(async()=>(await probe()).starCount===1,'restore star after mouse-focus check');
    await companion.webview.postMessage({type:'fixture:menu',selector:'.chat:nth-child(2) .title'});
    const clickedContext=(await probe()).menuContext;
    assert.equal(clickedContext.navigatorChatId,id(11),'right-click resolves nested title to its own row');
    assert.equal(clickedContext.preventDefaultContextMenuItems,true);
    assert.equal(clickedContext.navigatorHasCustomName,false,'unnamed chat does not expose reset');
    assert.equal(clickedContext.navigatorHasQuestions,false,'chat without async questions does not expose clear');
    const clearCommand='codexNavigator.sidebar.clearQuestions';
    const clearMenu=require('../package.json').contributes.menus['webview/context'].find(item=>item.command===clearCommand);
    assert.match(clearMenu.when,/&& navigatorHasQuestions$/,'native menu requires the question context');
    const navigatorUi=require.cache[require.resolve('../dist/chat-sidebar')].require('vscode');
    const renameInput=navigatorUi.window.showInputBox, nameNotice=navigatorUi.window.showInformationMessage;
    let originalNameShown;
    try {
      navigatorUi.window.showInputBox=async options=>{assert.match(options.prompt,/Fixture chat 11/);return 'My named chat';};
      navigatorUi.window.showInformationMessage=async text=>{originalNameShown=text;};
      await vscode.commands.executeCommand('codexNavigator.sidebar.rename',clickedContext);
      await until(async()=>(await probe()).text.includes('My named chat'),'Navigator displays custom chat name');
      await companion.webview.postMessage({type:'fixture:menu',selector:'.chat:nth-child(2) .title'});
      assert.equal((await probe()).menuContext.navigatorHasCustomName,true,'renamed chat exposes reset');
      await vscode.commands.executeCommand('codexNavigator.sidebar.originalName',clickedContext);
      assert.equal(originalNameShown,'Fixture chat 11','native action displays unchanged Codex title');
      await companion.webview.postMessage({type:'fixture:search',value:'Fixture chat 11'});
      await until(async()=>{const p=await probe();return p.rows===1&&p.text.includes('My named chat');},'original title remains searchable');
      await companion.webview.postMessage({type:'fixture:search',value:''});
      await vscode.commands.executeCommand('codexNavigator.sidebar.resetName',clickedContext);
      await until(async()=>{const p=await probe();return !p.text.includes('My named chat')&&p.rows>2;},'reset restores Codex title');
      await companion.webview.postMessage({type:'fixture:menu',selector:'.chat:nth-child(2) .title'});
      assert.equal((await probe()).menuContext.navigatorHasCustomName,false,'reset removes the custom-name menu context');
    } finally {navigatorUi.window.showInputBox=renameInput;navigatorUi.window.showInformationMessage=nameNotice;}

    await companion.webview.postMessage({type:'fixture:click',selector:'.chat:nth-child(2) .star'});
    assert.equal((await probe()).stars,'\u2605','background menu action preserves first row star');
    await companion.webview.postMessage({type:'fixture:key',selector:'.chat:nth-child(3) .open',key:'F10',shiftKey:true});
    assert.equal((await probe()).menuContext.navigatorChatId,id(10),'Shift+F10 targets focused row');
    await companion.webview.postMessage({type:'fixture:key',selector:'.chat:nth-child(4) .open',key:'ContextMenu'});
    assert.equal((await probe()).menuContext.navigatorChatId,id(9),'Menu key targets focused row');
    for (const height of [100,240,400]) {
      await companion.webview.postMessage({type:'fixture:size',width:2600,height});
      await until(async () => {const p=await probe();return p.columns>4&&p.fits;},'wide columns beyond four at height '+height);
    }
    for(const height of [140,240,400]) {
      await companion.webview.postMessage({type:'fixture:size',width:780,height});
      await until(async()=>(await probe()).rows>0,'rows ready for label measurement');
      const measured=new Promise(resolve=>{probeResolve=resolve;});
      await companion.webview.postMessage({type:'fixture:labelSize'});
      const result=await measured;
      assert.equal(result.after,result.before,'long labels never increase row height');
      assert.equal(result.nowrap,'nowrap');assert.equal(result.ellipsis,'ellipsis');
      assert.equal(result.truncated,true);assert.equal(result.controls,true);assert.equal(result.hoverMatches,true);
    }
    await companion.webview.postMessage({type:'fixture:size',width:780,height:140});
    const colourTargetPicker=navigatorUi.window.showQuickPick;
    navigatorUi.window.showQuickPick=async items=>(await items).find(item=>item.shared===false);
    try {
      const colourChoice=vscode.commands.executeCommand('codexNavigator.setChatColour',target);
      await until(async () => !(await probe()).pickerHidden,'colour options replace Navigator contents');
      assert.ok((await probe()).paletteCount>=32,'expanded palette plus presets');
      assert.ok(!(await probe()).pickerTarget.includes('local/'),'picker heading uses a chat title rather than an internal ID');
      await companion.webview.postMessage({type:'fixture:input',selector:'#colour-hex',value:'#abc'});
      await until(async () => (await probe()).pickerNative==='#aabbcc','hex synchronises picker');
      await companion.webview.postMessage({type:'fixture:input',selector:'#colour-hex',value:'invalid'});
      await until(async () => (await probe()).pickerDisabled,'invalid hex cannot be applied');
      await companion.webview.postMessage({type:'fixture:click',selector:'#colour-custom'});
      await companion.webview.postMessage({type:'fixture:input',selector:'#colour-hue',value:'120'});
      await until(async () => !(await probe()).pickerDisabled,'spectrum controls select valid colour');
      await companion.webview.postMessage({type:'fixture:input',selector:'#colour-hex',value:'#abc'});
      await companion.webview.postMessage({type:'fixture:click',selector:'#colour-apply'});
      await colourChoice;
      await until(async () => (await probe()).pickerHidden&&(await probe()).colour==='rgb(170, 187, 204)','apply returns to coloured chats');
      const cancelChoice=vscode.commands.executeCommand('codexNavigator.setChatColour',target);
      await until(async () => !(await probe()).pickerHidden,'reopen in-panel picker');
      await companion.webview.postMessage({type:'fixture:input',selector:'#colour-hex',value:'#f00'});
      await companion.webview.postMessage({type:'fixture:click',selector:'#colour-cancel'});await cancelChoice;
      await until(async () => (await probe()).pickerHidden&&(await probe()).colour==='rgb(170, 187, 204)','cancel preserves saved colour');
    } finally { navigatorUi.window.showQuickPick=colourTargetPicker; }
    await companion.webview.postMessage({type:'fixture:size',width:1100,height:600});
    await companion.webview.postMessage({type:'fixture:click',selector:'.goal'});
    await until(async () => (await probe()).goalStatus==='active'&&(await probe()).spinners===1,'running goal animates without activity hooks');
    assert.deepEqual((await probe()).nameOrder,['open','goal','spinner'],'goal-only spinner follows goal icon');
    assert.ok((await probe()).titleHeight <= (await probe()).titleLineHeight + 0.5,'goal and activity condense the title to one line');
    await companion.webview.postMessage({type:'fixture:click',selector:'.goal'});
    await until(async () => (await probe()).goalStatus==='paused'&&(await probe()).spinners===0,'pausing an idle goal removes its spinner');
    await companion.webview.postMessage({type:'fixture:click',selector:'.goal'});
    await until(async () => (await probe()).goalStatus==='active'&&(await probe()).spinners===1,'resuming restores goal animation');
    await companionContext.globalState.update('activityHooks.enabled',true);
    const { recordEvent } = require('../tools/chat-activity.cjs');
    assert.equal(notificationConfig.get('keepAwakeWhileWorking'), 'off');
    assert.equal(notificationConfig.get('keepAwakeTarget'), 'computerAndScreen');
    if (process.platform === 'win32') {
      const { WindowsPowerRequest } = require('../dist/keep-awake');
      const originalUpdate = WindowsPowerRequest.prototype.update, requests = [];
      WindowsPowerRequest.prototype.update = (mode, target) => requests.push({ mode, target });
      try {
        await recordEvent(process.env.CODEX_HOME,{session_id:id(12),turn_id:'power-test',hook_event_name:'UserPromptSubmit'});
        await notificationConfig.update('keepAwakeWhileWorking','pluggedIn',vscode.ConfigurationTarget.Global);
        await until(() => requests.at(-1)?.mode === 'pluggedIn', 'keep awake detects a running VS Code chat');
        assert.equal(requests.at(-1).target, 'computerAndScreen');
        await notificationConfig.update('keepAwakeTarget','computerOnly',vscode.ConfigurationTarget.Global);
        await until(() => requests.at(-1)?.mode === 'pluggedIn' && requests.at(-1).target === 'computerOnly',
          'switching targets lets the display time out during the same turn');
        await recordEvent(process.env.CODEX_HOME,{session_id:id(12),turn_id:'power-test',hook_event_name:'Stop'});
        await until(() => requests.at(-1)?.mode === 'off', 'completion releases power despite an active goal');
        await notificationConfig.update('keepAwakeWhileWorking','always',vscode.ConfigurationTarget.Global);
        await recordEvent(process.env.CODEX_HOME,{session_id:id(12),turn_id:'power-second',hook_event_name:'UserPromptSubmit'});
        await until(() => requests.at(-1)?.mode === 'always', 'new work uses the new power setting');
        assert.equal(requests.at(-1).target, 'computerOnly');
        await notificationConfig.update('keepAwakeTarget',undefined,vscode.ConfigurationTarget.Global);
        await until(() => requests.at(-1)?.mode === 'always' && requests.at(-1).target === 'computerAndScreen',
          'resetting the target restores the display request');
        await notificationConfig.update('keepAwakeWhileWorking',undefined,vscode.ConfigurationTarget.Global);
        await until(() => requests.at(-1)?.mode === 'off', 'turning off releases power during work');
      } finally {
        WindowsPowerRequest.prototype.update = originalUpdate;
      }
    }
    await recordEvent(process.env.CODEX_HOME,{session_id:id(12),turn_id:'fixture-a',hook_event_name:'UserPromptSubmit'});
    await until(async () => (await probe()).spinners===1,'hook record starts spinner via watcher');
    await until(async () => (await probe()).goalStatus==='active','active goal appears');
    assert.equal((await probe()).spinnerWidth,10,'smaller spinner');
    const centres=(await probe()).iconCentres;assert.ok(Math.max(...centres)-Math.min(...centres)<0.5,'indicators share a centre');
    assert.ok((await probe()).separators.every(x=>x.width==='1px'&&x.pointer==='none'),'themed separators do not intercept clicks');
    await companion.webview.postMessage({type:'fixture:click',selector:'.goal'});
    await until(async () => (await probe()).goalStatus==='paused'&&(await probe()).spinners===1,'working turn retains its spinner when goal is paused');
    assert.ok((await probe()).goalTitle.includes('resume'));
    await companion.webview.postMessage({type:'fixture:click',selector:'.goal'});
    await until(async () => (await probe()).goalStatus==='active','resume goal');
    assert.deepEqual((await probe()).nameOrder,['open','goal','spinner'],'name, goal, spinner order');
    await recordEvent(process.env.CODEX_HOME,{session_id:id(11),turn_id:'fixture-b',hook_event_name:'UserPromptSubmit'});
    await until(async () => (await probe()).spinners===2,'simultaneous chat activity');
    fs.appendFileSync(activityTranscript,JSON.stringify({timestamp:new Date().toISOString(),type:'event_msg',payload:{type:'task_complete',turn_id:'fixture-a'}})+'\n');
    await recordEvent(process.env.CODEX_HOME,{session_id:id(12),turn_id:'fixture-a',hook_event_name:'Stop'});
    await until(async () => (await probe()).spinners===2&&(await probe()).readyDots===1,'active goal keeps spinning after turn completion');
    await until(() => notificationRequests.some(request => request.message === 'Codex finished a response.'), 'completion reaches alert delivery');
    assert.equal(notificationRequests.find(request => request.kind === 'finished').sound, true, 'default completion sound is enabled in either focus state');
    assert.equal(notificationRequests.find(request => request.kind === 'finished').volume,50);
    await notificationConfig.update('notificationVolume',25,vscode.ConfigurationTarget.Global);
    await vscode.commands.executeCommand('codexNavigator.testNotification');
    assert.equal(notificationRequests.at(-1).volume,25,'preview uses changed volume without reload');
    const completionAlerts = notificationRequests.length;
    await companionProvider.refresh();
    assert.equal(notificationRequests.length, completionAlerts, 'repeated completion refresh never delivers twice');
    await companion.webview.postMessage({type:'fixture:click',selector:'.goal'});
    await until(async () => (await probe()).goalStatus==='paused'&&(await probe()).spinners===1,'pause clears only the goal spinner');
    await companion.webview.postMessage({ type:'fixture:click',selector:'.chat .open' });
    await until(async () => (await probe()).readyDots===0,'opening completed chat clears ready dot');
    await recordEvent(process.env.CODEX_HOME,{session_id:id(11),turn_id:'fixture-b',hook_event_name:'Interrupt'});
    await until(async () => (await probe()).spinners===0,'interruption clears spinner');
    // Exercise the complete reader -> host -> webview path with no live runtime,
    // no active goal and an expired hook. The compaction body is synthetic.
    const activityLine=(type,payload)=>JSON.stringify({timestamp:new Date().toISOString(),type,payload})+'\n';
    const questionMenu=async()=>{
      await companion.webview.postMessage({type:'fixture:menu',selector:'.chat[data-vscode-context*="'+id(12)+'"] .title'});
      const menu=(await probe()).menuContext;
      assert.equal(menu.navigatorChatId,id(12)); return menu;
    };
    fs.appendFileSync(activityTranscript, activityLine('event_msg', { type: 'task_started', turn_id: 'fixture-question' }));
    await companionProvider.refresh();
    fs.appendFileSync(activityTranscript, activityLine('response_item', { type: 'function_call', name: 'request_user_input', call_id: 'fixture-question-1' }));
    await companionProvider.refresh();
    await until(() => notificationRequests.some(request => request.message === 'Codex needs your answer.'), 'blocking question reaches alert delivery');
    assert.equal(notificationRequests.find(request => request.kind === 'input').desktop, true, 'default question desktop notification is enabled in either focus state');
    assert.equal(notificationRequests.find(request => request.kind === 'input').volume,25,'question uses changed volume');
    await until(async () => (await probe()).questionIndicators.some(q=>q.label==='Waiting for your answer'&&!q.spinning),'blocking question shows stationary question mark');
    assert.equal((await questionMenu()).navigatorHasQuestions,false,'blocking answer does not expose async clear');
    await vscode.commands.executeCommand(clearCommand,await questionMenu());
    assert.equal(companionProvider.rows.find(row=>row.id===id(12)).waitingFor,'answer','forced clear cannot dismiss a blocking request');
    await companion.webview.postMessage({type:'goals',ids:[id(12)],goals:{[id(12)]:{status:'active',objective:'Question fixture',createdAt:1}}});
    assert.equal((await probe()).questionIndicators[0].spinning,false,'a waiting answer overrides goal animation');
    await companion.webview.postMessage({type:'goals',ids:[id(12)],goals:{}});
    await notificationConfig.update('notificationVolume',undefined,vscode.ConfigurationTarget.Global);
    const inputAlerts = notificationRequests.length;
    await companionProvider.refresh();
    assert.equal(notificationRequests.length, inputAlerts, 'repeated waiting refresh never delivers twice');
    fs.appendFileSync(activityTranscript, activityLine('event_msg', { type: 'turn_aborted', turn_id: 'fixture-question' }));
    await companionProvider.refresh();
    fs.appendFileSync(activityTranscript, activityLine('event_msg', { type: 'task_started', turn_id: 'fixture-async-question' }));
    await companionProvider.refresh();
    const readRuntime = RuntimeActivity.prototype.read;
    RuntimeActivity.prototype.read = async () => new Map([[id(12), { status: 'working', workedAt: 0 }]]);
    try {
      fs.appendFileSync(activityTranscript,
        activityLine('response_item', { type: 'function_call', name: 'request_user_input_async', call_id: 'async-q1', arguments: JSON.stringify({questions:[{title:'First fixture question'},{title:'Second fixture question'}]}) })
        + activityLine('response_item', { type: 'function_call_output', call_id: 'async-q1', output: '{"accepted":true}' })
        + activityLine('response_item', { type: 'function_call', name: 'sleep', call_id: 'async-sleep' }));
      await companionProvider.refresh();
      await until(() => notificationRequests.some(request => request.message === 'Codex has a question for you.'), 'async prompt survives acknowledgement and live working status');
      assert.equal(companionProvider.rows.find(row => row.id === id(12)).activity, 'working');
      await until(async () => (await probe()).questionIndicators.some(q=>q.label==='Working \u00b7 2 unanswered questions'&&q.spinning&&q.markAnimation==='none'),'stationary question mark overlays rotating ring');
      await companion.webview.postMessage({type:'fixture:click',selector:'.chat .open'});
      await companionProvider.refresh();
      assert.equal(companionProvider.rows.find(row=>row.id===id(12)).questionCount,2,'opening the chat does not answer questions');
      const asyncAlerts = notificationRequests.length;
      await companionProvider.refresh();
      assert.equal(notificationRequests.length, asyncAlerts, 'async question alerts once while work continues');
      const queuedQuestion=notificationRequests.find(request=>request.questionId==='async-q1');
      assert.ok(queuedQuestion.canDeliver('sound'),'unanswered question remains deliverable');
      const replyText=(call,index=0)=>'<send_user_message_question_reply>\n'+JSON.stringify([{
        questionItemId:JSON.stringify(['request_user_input_async',call,index]),question:'Fixture question',answer:'Fixture answer'
      }])+'\n</send_user_message_question_reply>';
      fs.appendFileSync(activityTranscript,activityLine('event_msg',{type:'user_message',message:replyText('async-q1')}));
      await companionProvider.refresh();
      assert.equal(queuedQuestion.canDeliver('sound'),true,'partial answer retains the remaining question');
      await until(async () => (await probe()).questionIndicators.some(q=>q.label==='Working \u00b7 1 unanswered question'),'partial answer updates the badge');
      fs.appendFileSync(activityTranscript,activityLine('event_msg',{type:'user_message',message:replyText('async-q1',1)}));
      await companionProvider.refresh();
      await until(async () => (await probe()).questionIndicators.length===0,'all answers clear question badge');
      assert.equal(queuedQuestion.canDeliver('sound'),false,'all answers cancel queued sound through live runtime overlay');
      assert.equal(queuedQuestion.canDeliver('desktop'),false,'answer cancels queued popup');
      fs.appendFileSync(activityTranscript,
        activityLine('response_item',{type:'function_call',name:'request_user_input_async',call_id:'async-q2',arguments:JSON.stringify({questions:[{title:'Fixture question'}]})})
        +activityLine('response_item',{type:'function_call_output',call_id:'async-q2',output:'{"accepted":true}'})
        +activityLine('event_msg',{type:'user_message',message:replyText('async-q2')}));
      await companionProvider.refresh();
      assert.equal(notificationRequests.length,asyncAlerts,'answer before refresh suppresses question notification');
      const appendQuestion=call=>fs.appendFileSync(activityTranscript,
        activityLine('response_item',{type:'function_call',name:'request_user_input_async',call_id:call,arguments:JSON.stringify({questions:[{title:'Recovery fixture'}]})})
        +activityLine('response_item',{type:'function_call_output',call_id:call,output:'{"accepted":true}'}));
      appendQuestion('async-clear');
      await companionProvider.refresh();
      await until(async()=>(await probe()).questionIndicators.length===1,'recovery question is shown');
      const clearContext=await questionMenu();
      assert.equal(clearContext.navigatorHasQuestions,true,'async question exposes clear');
      const beforeClear=fs.readFileSync(activityTranscript,'utf8');
      const clearAlert=notificationRequests.find(request=>request.questionId==='async-clear');
      assert.ok(clearAlert?.canDeliver('sound'));
      await vscode.commands.executeCommand(clearCommand,clearContext);
      await until(async()=>(await probe()).questionIndicators.length===0,'menu clears the async indicator');
      assert.equal((await questionMenu()).navigatorHasQuestions,false,'clear action disappears immediately');
      assert.equal(clearAlert.canDeliver('sound'),false,'clear cancels queued sound');
      assert.equal(clearAlert.canDeliver('desktop'),false,'clear cancels queued desktop alert');
      assert.equal(fs.readFileSync(activityTranscript,'utf8'),beforeClear,'clear leaves the Codex transcript untouched');
      await companionProvider.refresh();
      assert.equal(companionProvider.rows.find(row=>row.id===id(12)).questionCount,0,'transcript replay stays cleared');
      appendQuestion('async-after-clear');
      await companionProvider.refresh();
      await until(async()=>(await probe()).questionIndicators.length===1,'a new question still appears');
      assert.equal((await questionMenu()).navigatorHasQuestions,true,'new question exposes the action again');
      assert.ok(notificationRequests.some(request=>request.questionId==='async-after-clear'),'new question still alerts');
      await vscode.commands.executeCommand(clearCommand,await questionMenu());
      RuntimeActivity.prototype.read=async()=>new Map([[id(12),{status:'waiting',waitingFor:'approval',detail:'Waiting for approval',workedAt:0}]]);
      await companionProvider.refresh();
      await until(async()=>{const p=await probe();return p.waitingDots===1&&p.questionIndicators.length===0;},'approval retains its distinct dot');
      assert.equal((await questionMenu()).navigatorHasQuestions,false,'approval does not expose async clear');
      RuntimeActivity.prototype.read=async()=>new Map([[id(12),{status:'working',workedAt:0}]]);
    } finally { RuntimeActivity.prototype.read = readRuntime; }
    fs.appendFileSync(activityTranscript, activityLine('event_msg', { type: 'turn_aborted', turn_id: 'fixture-async-question' }));
    await companionProvider.refresh();
    await recordEvent(process.env.CODEX_HOME,{session_id:id(12),turn_id:'fixture-compaction',hook_event_name:'UserPromptSubmit'});
    fs.appendFileSync(activityTranscript,activityLine('event_msg',{type:'task_started',turn_id:'fixture-compaction'}));
    await companionProvider.refresh();
    await until(async () => (await probe()).spinners===1,'new turn reaches sidebar');
    const hookFile=path.join(process.env.CODEX_HOME,'codex-navigator','activity',id(12)+'.json');
    const expiredHook=JSON.parse(fs.readFileSync(hookFile,'utf8'));expiredHook.observedAt=expiredHook.workedAt=Date.now()-20*60000;
    fs.writeFileSync(hookFile,JSON.stringify(expiredHook));
    fs.appendFileSync(activityTranscript,activityLine('compacted',{message:'x'.repeat(12*1024*1024)})
      +activityLine('turn_context',{turn_id:'fixture-compaction'})
      +activityLine('event_msg',{type:'item_completed',turn_id:'fixture-compaction',item:{type:'ContextCompaction',id:'compact'}}));
    await companionProvider.refresh();
    await until(async () => (await probe()).spinners===1,'compaction completion restores sidebar spinner before another tool call with expired hook');
    assert.equal(companionProvider.rows.find(row=>row.id===id(12)).activity,'working');
    fs.appendFileSync(activityTranscript,activityLine('event_msg',{type:'item_completed',turn_id:'fixture-compaction',
      item:{type:'CommandExecution',output:'x'.repeat(180000)}})
      +activityLine('response_item',{type:'custom_tool_call_output',call_id:'large-output',output:'x'.repeat(80000)}));
    await companionProvider.refresh();
    await until(async () => (await probe()).spinners===1,'large tool output retains sidebar spinner');

    fs.appendFileSync(activityTranscript,activityLine('event_msg',{type:'task_complete',turn_id:'fixture-compaction'}));
    await recordEvent(process.env.CODEX_HOME,{session_id:id(12),turn_id:'fixture-compaction',hook_event_name:'Stop'});
    await companionProvider.refresh();
    await until(async () => (await probe()).spinners===0&&(await probe()).readyDots===1,'post-compaction completion removes spinner and shows ready');
    const rotatedTranscript=path.join(path.dirname(activityTranscript),'rollout-2099-09-28T12-00-00-'+id(12)+'_'+id(90)+'.jsonl');
    fs.writeFileSync(rotatedTranscript,fs.readFileSync(activityTranscript,'utf8').split('\n')[0]+'\n'
      +activityLine('event_msg',{type:'task_started',turn_id:'fixture-rotation'}));
    await until(async () => {
      await companionProvider.refresh();
      return (await probe()).spinners===1;
    },'rotated transcript starts spinner despite completed original and stale hooks');
    fs.appendFileSync(rotatedTranscript,activityLine('event_msg',{type:'task_complete',turn_id:'fixture-rotation'}));
    await companionProvider.refresh();
    await until(async () => (await probe()).spinners===0,'rotated transcript completion clears spinner');
    fs.unlinkSync(rotatedTranscript);
    await recordEvent(process.env.CODEX_HOME,{session_id:id(12),turn_id:'fixture-interrupt',hook_event_name:'UserPromptSubmit'});
    fs.appendFileSync(activityTranscript,activityLine('event_msg',{type:'task_started',turn_id:'fixture-interrupt'}));
    await companionProvider.refresh();
    await until(async () => (await probe()).spinners===1,'interrupt fixture reaches sidebar');
    await recordEvent(process.env.CODEX_HOME,{session_id:id(12),turn_id:'fixture-interrupt',hook_event_name:'Interrupt'});
    await companionProvider.refresh();
    await until(async () => (await probe()).spinners===0,'newer interrupt overrides cached working transcript in sidebar');
    await companion.webview.postMessage({type:'fixture:leave'});
    assert.equal((await probe()).ids[0],id(12),'background completion and interruption do not change native order');
    nativeRecent=[nativeRecent.find(row=>row.id===id(11)),...nativeRecent.filter(row=>row.id!==id(11))];
    await companionProvider.refresh();
    await until(async () => (await probe()).ids[0]===id(11),'native recency change updates Navigator');
    nativeRecent=undefined;
    await companionProvider.refresh();
    assert.equal((await probe()).ids[0],id(11),'native read failure preserves last order');
    await companion.webview.postMessage({ type: 'fixture:search', value: 'chat 3' });
    await until(async () => (await probe()).rows === 1, 'search older chats');
    await companion.webview.postMessage({ type: 'fixture:click', selector: '.chat .open' });
    try { await until(() => selected?.path === '/local/' + id(3), 'VS Code dispatches selection through extension URI handler'); } catch (error) { throw new Error(error.message + ' ' + JSON.stringify(await probe()) + ' selected=' + selected?.toString()); }
    assert.equal(selected.authority, 'openai.chatgpt');
    await until(async()=>(await probe()).selectedCount===1,'successful navigation highlights one chat');
    assert.equal((await probe()).selectedDuration,'180s');
    const olderVisit=Date.now()-90000;
    await companion.webview.postMessage({type:'selectedChat',id:id(3),at:olderVisit});
    await companion.webview.postMessage({type:'fixture:search',value:''});
    await until(async()=>(await probe()).rows>1,'show visited chats together');
    await companion.webview.postMessage({type:'fixture:click',selector:'.open[data-focus="'+id(4)+':open"]'});
    await until(async()=>Number.isFinite((await probe()).selectionTimes[id(4)]),'second chat receives its own timer');
    let visits=await probe();assert.equal(visits.selectionTimes[id(3)],olderVisit,'new visit preserves older timer');
    assert.ok(parseFloat(visits.selectionDelays[id(3)])<=-90,'rerender continues older fade');
    const fourthVisit=visits.selectionTimes[id(4)];
    await companion.webview.postMessage({type:'fixture:click',selector:'.open[data-focus="'+id(3)+':open"]'});
    await until(async()=>(await probe()).selectionTimes[id(3)]>olderVisit,'revisiting refreshes its timer');
    visits=await probe();assert.equal(visits.selectionTimes[id(4)],fourthVisit,'revisit preserves other timer');
    const highlightConfig=vscode.workspace.getConfiguration('codexNavigator');
    await highlightConfig.update('highlightMode','last',vscode.ConfigurationTarget.Workspace);
    await until(async()=>(await probe()).selectedCount===1,'last-only mode applies without reload');
    assert.ok(Object.hasOwn((await probe()).selectionDelays,id(3)),'only latest visit highlighted');
    await highlightConfig.update('highlightMode','off',vscode.ConfigurationTarget.Workspace);
    await until(async()=>(await probe()).selectedCount===0,'master switch disables highlights');
    await highlightConfig.update('highlightMode','recent',vscode.ConfigurationTarget.Workspace);
    await until(async()=>(await probe()).selectedCount>=2,'all recent visits restored');
    assert.equal((await probe()).selectionTimes[id(4)],fourthVisit,'changing display settings preserves timers');

    await highlightConfig.update('highlightDurationSeconds',600,vscode.ConfigurationTarget.Workspace);
    await until(async()=>(await probe()).selectedDuration==='600s','configured duration applies without reload');
    const fiveMinutesAgo=Date.now()-300000;
    await companion.webview.postMessage({type:'selectedChat',id:id(4),at:fiveMinutesAgo});
    await until(async()=>(await probe()).selectionTimes[id(4)]===fiveMinutesAgo,'longer duration retains a visit beyond three minutes');
    await highlightConfig.update('highlightDurationSeconds',60,vscode.ConfigurationTarget.Workspace);
    await until(async()=>(await probe()).selectionTimes[id(4)]===undefined,'shorter duration expires older visits without restarting timers');
    await highlightConfig.update('highlightDurationSeconds',180,vscode.ConfigurationTarget.Workspace);
    await until(async()=>(await probe()).selectedDuration==='180s','default duration restored');

    await companion.webview.postMessage({type:'selectedChat',id:id(4),at:Date.now()-180001});
    await until(async()=>(await probe()).selectionTimes[id(4)]===undefined,'expired visit is removed');
    assert.equal(fixture.visible, true, 'conversation appears in sidebar');
    assert.equal(companion.visible, true, 'Navigator stays visible in same sidebar container');
    await companion.webview.postMessage({type:'fixture:search',value:''});
    await until(async()=>(await probe()).ids.includes(id(4)),'pin target visible');
    const pinnedPosition=(await probe()).ids.indexOf(id(4));
    await companion.webview.postMessage({type:'fixture:click',selector:'.pin[data-focus="'+id(4)+':pin"]'});
    await until(()=>companionProvider.profiles.get('pinnedChats.v1',{})[id(4)],'pin persisted');
    assert.deepEqual((await probe()).pinOrder,['label','star','pin'],'pin follows star');
    await companion.webview.postMessage({type:'fixture:leave'});
    nativeRecent=(await readRecentConversations(process.env.CODEX_HOME)).filter(row=>row.id!==id(4)).reverse();
    await companionProvider.refresh();
    await until(async()=>(await probe()).ids.indexOf(id(4))===pinnedPosition,'missing old pinned chat keeps its slot');
    nativeRecent.push({id:id(4),title:'Old pinned chat',updatedAt:'2026-01-01T00:00:00Z',recencyAt:Date.now()-172800000});
    const seen=companionContext.globalState.get('activitySeen.v1',{});delete seen[id(4)];await companionContext.globalState.update('activitySeen.v1',seen);
    await companionProvider.refresh();
    await until(async()=>(await probe()).text.includes('Old pinned chat'),'pin bypasses 24-hour filter');
    await companion.webview.postMessage({type:'fixture:click',selector:'.pin[data-focus="'+id(4)+':pin"]'});
    await until(async()=>!(await probe()).ids.includes(id(4)),'unpin restores age filtering');
    await companion.webview.postMessage({type:'fixture:menu',selector:'.chat .title'});
    const repoMenu=await probe();assert.equal(repoMenu.customMenuPresent,false,'menu is owned by VS Code, outside the webview');
    const selectedId=repoMenu.menuContext.navigatorChatId;
    const originalPicker=vscode.window.showQuickPick;let offered;
    try {
      vscode.window.showQuickPick=async items=>{offered=await items;return offered[1];};
      await vscode.commands.executeCommand('codexNavigator.sidebar.repositories',repoMenu.menuContext);
    } finally { vscode.window.showQuickPick=originalPicker; }
    assert.equal(offered.length,2,'repository picker includes both workspace Git roots');
    await until(()=>companionProvider.profiles.get('repositoryAssignments.v1',{})['local/'+selectedId]?.root===offered[1].assignment.root,'native repository command preserves clicked chat identity');
    await vscode.commands.executeCommand('codexNavigator.showRepositoryColours');
    await until(async()=>!(await probe()).repositoryPageHidden&&(await probe()).repositoryRoots.length===2,'repository colours replaces chat contents');
    const colourRoot=(await probe()).repositoryRoots[0];
    await companion.webview.postMessage({type:'fixture:menu',selector:'.repository'});
    const colourContext=(await probe()).menuContext;
    assert.equal(colourContext.webviewSection,'navigatorRepository');assert.equal(colourContext.navigatorRepositoryRoot,colourRoot);
    const colourCommand=vscode.commands.executeCommand('codexNavigator.sidebar.repositoryColour',colourContext);
    await until(async()=>!(await probe()).pickerHidden,'repository picker opens in panel');
    await companion.webview.postMessage({type:'fixture:input',selector:'#colour-hex',value:'#B56ADD'});
    await companion.webview.postMessage({type:'fixture:click',selector:'#colour-apply'});
    await colourCommand;
    await until(async()=>(await probe()).pickerHidden&&!(await probe()).repositoryPageHidden,'apply returns to repository list');
    await until(()=>vscode.workspace.getConfiguration('codexNavigator').get('repositoryColours',{})[repositoryColourKey(colourRoot)]==='#B56ADD','chosen repository colour saved');
    const repeatedColour=vscode.commands.executeCommand('codexNavigator.sidebar.repositoryColour',colourContext);
    await until(async()=>!(await probe()).pickerHidden,'reopen repository palette');
    assert.ok((await probe()).paletteFooterGap<=12,'controls stay beside the palette without a stretched gap');
    const red='.colour-swatch[data-colour="#E45B65"]';
    await companion.webview.postMessage({type:'fixture:click',selector:red});
    await until(async()=>(await probe()).pickerNative==='#e45b65','first swatch click previews');
    assert.equal((await probe()).pickerHidden,false);
    assert.equal(vscode.workspace.getConfiguration('codexNavigator').get('repositoryColours',{})[repositoryColourKey(colourRoot)],'#B56ADD','preview does not save');
    await companion.webview.postMessage({type:'fixture:click',selector:'.colour-swatch[data-colour="#E58C42"]'});
    await companion.webview.postMessage({type:'fixture:click',selector:red});
    assert.equal((await probe()).pickerHidden,false,'changing swatches resets confirmation');
    await companion.webview.postMessage({type:'fixture:click',selector:red});await repeatedColour;
    await until(async()=>(await probe()).pickerHidden&&!(await probe()).repositoryPageHidden,'second click applies and returns to repositories');
    assert.equal(vscode.workspace.getConfiguration('codexNavigator').get('repositoryColours',{})[repositoryColourKey(colourRoot)],'#E45B65');
    const alreadySelected=vscode.commands.executeCommand('codexNavigator.sidebar.repositoryColour',colourContext);
    await until(async()=>!(await probe()).pickerHidden,'reopening resets click confirmation');
    await companion.webview.postMessage({type:'fixture:click',selector:red});
    assert.equal((await probe()).pickerHidden,false,'initially selected colour still takes two clicks');
    await companion.webview.postMessage({type:'fixture:click',selector:'#colour-cancel'});await alreadySelected;
    await companion.webview.postMessage({type:'fixture:click',selector:'#repositoryBack'});
    await until(async()=>(await probe()).repositoryPageHidden&&(await probe()).rows>0,'back restores chats');
    const labelPicker = navigatorUi.window.showQuickPick;
    const routingBefore = { ...companionProvider.profiles.get('customRouting.v1') };
    const labelColour = async (uri, hex, shared) => {
      navigatorUi.window.showQuickPick = async items => (await items).find(item => item.shared === shared);
      const changing = vscode.commands.executeCommand('codexNavigator.setChatColour', uri);
      await until(async()=>!(await probe()).pickerHidden,'custom label colour picker');
      await companion.webview.postMessage({type:'fixture:input',selector:'#colour-hex',value:hex});
      await companion.webview.postMessage({type:'fixture:click',selector:'#colour-apply'});
      await changing;
      await until(async()=>(await probe()).pickerHidden,'custom label colour saved');
    };
    try {
      await vscode.commands.executeCommand('codexNavigator.setCustomLabel',target,'UBC');
      await labelColour(target,'#6655FF',true);
      await vscode.commands.executeCommand('codexNavigator.setCustomLabel',defaultTarget,'Other label');
      await vscode.commands.executeCommand('codexNavigator.setCustomLabel',defaultTarget,' ubc ');
      await until(async()=>{const c=(await probe()).rowColours;return c[id(11)]==='rgb(102, 85, 255)'&&c[id(12)]===c[id(11)];},'renamed label inherits existing UBC colour');
      await labelColour(defaultTarget,'#00AA00',true);
      await until(async()=>{const c=(await probe()).rowColours;return c[id(11)]==='rgb(0, 170, 0)'&&c[id(12)]===c[id(11)];},'shared colour updates both UBC chats');
      await labelColour(defaultTarget,'#FF0000',false);
      await labelColour(target,'#6655FF',true);
      await until(async()=>{const c=(await probe()).rowColours;return c[id(11)]==='rgb(255, 0, 0)'&&c[id(12)]==='rgb(102, 85, 255)';},'explicit chat override survives shared colour changes');
      assert.deepEqual(companionProvider.profiles.get('customRouting.v1'),{...routingBefore,['local/'+id(11)]:vscode.Uri.file(path.join(root,'parent')).fsPath},'new custom labels retain their assigned repository; shared colours do not change routing');
    } finally { navigatorUi.window.showQuickPick = labelPicker; }
    const filled = await probe();
    assert.ok(filled.fits, 'frame filling keeps complete chat cells within bounds');
    assert.ok(filled.rowHeight <= 70, 'frame fitting preserves compact readable rows');
    // Profile switching uses the actual command and webview, without reloading Codex.
    const profilePicker = navigatorUi.window.showQuickPick, profileInput = navigatorUi.window.showInputBox;
    const routingSnapshot = JSON.stringify(companionProvider.profiles.shared('routingScopes.v1', {}));
    try {
      let step = 0;
      navigatorUi.window.showQuickPick = async choices => step++ === 0 ? choices.find(item => item.id === 'create') : choices.find(item => item.copy === true);
      navigatorUi.window.showInputBox = async () => 'Education';
      await vscode.commands.executeCommand('codexNavigator.chatProfiles');
      const customId = companionProvider.profiles.activeId;
      assert.notEqual(customId, 'default');
      assert.equal(companionContext.workspaceState.get('chatProfile.v1'), customId);
      await until(()=>companion.description?.includes('Education'),'custom profile name visible');
      await vscode.commands.executeCommand('codexNavigator.setCustomLabel', target, 'School profile');
      navigatorUi.window.showQuickPick = async choices => choices.find(item => item.id === 'default');
      await vscode.commands.executeCommand('codexNavigator.chatProfiles');
      await until(async()=>(await probe()).rowColours[id(12)]==='rgb(102, 85, 255)','Default colour restored after profile switch');
      assert.equal(companionProvider.profiles.get('customLabels.v1')['local/'+id(12)],'UBC');
      assert.equal(JSON.stringify(companionProvider.profiles.shared('routingScopes.v1', {})),routingSnapshot,'organisation profile switches do not redirect routing');
      assert.equal(companionContext.workspaceState.get('chatProfile.v1'),'default');
    } finally { navigatorUi.window.showQuickPick=profilePicker; navigatorUi.window.showInputBox=profileInput; }
    const setupChecks = await require('./setup-integration.cjs').run(companionContext, vscode, until, companionProvider.profiles);
    // Setup's automatic-label test deliberately replaces this chat's custom label.
    await vscode.commands.executeCommand('codexNavigator.setCustomLabel',target,'UBC');
    const {sidebarHookStatus}=require('../dist/hook-setup');
    companionProvider.activityReady=async()=>sidebarHookStatus(companionContext,process.env.CODEX_HOME);
    await companionProvider.refresh();
    await until(async()=>{const p=await probe();return !p.welcome&&p.rows>0&&!p.activityNotice;},'removed hooks preserve chats without reminders');
    companionProvider.activityReady=async()=>{throw Error('Temporary metadata outage');};
    await companionProvider.refresh();
    assert.equal((await probe()).welcome,false,'an inconclusive background check cannot reopen onboarding');
    companionProvider.activityReady=async()=>({ready:true,message:'Fixture hooks verified'});
    await companionProvider.refresh();
    await until(async()=>!(await probe()).welcome,'verified readiness restores preserved chats');

    // Only the disposable profile's real SecretStorage is altered by this test.
    // There is no shipping clock override or access bypass.
    const protectedKey='license.production.v1';
    const instructionConfig=vscode.workspace.getConfiguration('codexNavigator');
    const { profileFilename: routingProfileFilename }=require('../dist/routing-config');
    const routingRecord=routingProfileFilename(process.env.CODEX_HOME,vscode.workspace.workspaceFile.fsPath);
    const savedStars=companionProvider.profiles.get('starredChats.v1');
    const savedLabels=JSON.stringify(companionProvider.profiles.get('customLabels.v1'));
    const savedAssignments=JSON.stringify(companionProvider.profiles.get('repositoryAssignments.v1'));
    const goalWritesBefore=goalWrites;
    for (const legacyRecord of [
      JSON.stringify({version:1,trialStartedAt:Date.now()-8*86400000,observedAt:Date.now()}),
      JSON.stringify({version:1,activation:{key:'synthetic-retired-key',validatedAt:Date.now()}}),
      '{malformed legacy record',
    ]) {
      await companionContext.secrets.store(protectedKey,legacyRecord);
      await until(async()=>await companionContext.secrets.get(protectedKey)===legacyRecord,
        'VS Code exposes the stored fixture value before Navigator actions');
      await companionProvider.refresh();
      const state=await probe();
      assert.equal(state.licensePresent,false);assert.ok(state.rows>0,'legacy licence state never blocks chats');
      const chatUri=vscode.Uri.parse('openai-codex://route/local/'+id(12));
      await vscode.commands.executeCommand('codexNavigator.toggleStar',chatUri);
      assert.notDeepEqual(companionProvider.profiles.get('starredChats.v1'),savedStars,'host actions remain available');
      await vscode.commands.executeCommand('codexNavigator.toggleStar',chatUri);
      assert.equal(await companionContext.secrets.get(protectedKey),legacyRecord,'obsolete records are not migrated or erased');
    }
    assert.deepEqual(companionProvider.profiles.get('starredChats.v1'),savedStars);
    assert.equal(JSON.stringify(companionProvider.profiles.get('customLabels.v1')),savedLabels);
    assert.equal(JSON.stringify(companionProvider.profiles.get('repositoryAssignments.v1')),savedAssignments);
    assert.equal(goalWrites,goalWritesBefore,'legacy state changes never control Codex goals');
    fs.writeFileSync(path.join(root,'legacy-license-record.txt'),await companionContext.secrets.get(protectedKey));
    await instructionConfig.update('instructionRouting',true,vscode.ConfigurationTarget.Workspace);
    await vscode.commands.executeCommand('codexNavigator.refreshInstructionRouting');
    assert.equal(JSON.parse(fs.readFileSync(routingRecord,'utf8')).enabled,true);
    await instructionConfig.update('instructionRouting',false,vscode.ConfigurationTarget.Workspace);
    await vscode.commands.executeCommand('codexNavigator.refreshInstructionRouting');
    assert.equal(JSON.parse(fs.readFileSync(routingRecord,'utf8')).enabled,false,'routing removal remains available');
    const result = { phase: 'initial', passed: true, vscode: vscode.version,
      verified: [...setupChecks, 'dashboard file views render, keyboard drill-down and activity rewind work, and expansion and responsive tabs stay in sync', 'profile create/copy/switch preserves independent organisation and routing', 'frame height fitting with bounded row expansion', 'saved chats available before hook approval', 'hook outages preserve established chats with nonblocking diagnosis', 'shared custom-label colours and explicit chat overrides', 'Navigator rename and original-title lookup/search/reset', 'natural visible count below and above eight', 'complete rows without scroll or Show more',
        'native recency order independent of activity', 'recency outage preserves order', 'whole-panel pointer ordering hold', 'safe title text', 'coloured label text', 'automatic distinct repository colours', 'multi-repo Auto default', 'Automatic versus No colour picker', 'star control', 'search',
        'height-driven layouts', 'width-dependent columns', 'resize preserves focus', 'column and fitted row counts survive webview reload', 'native header search',
        'native extension URI dispatch', 'both sidebar views visible', 'no patch bridge',
        'row context command dispatch', 'right-click/keyboard menu events', 'coloured stars beside repository labels',
        'no ellipsis control', 'outline stars on keyboard focus', 'more than four columns', 'in-panel colour palette and spectrum', 'hex validation and cancel', 'ready dot and acknowledgement', 'hook status watcher', 'spinner order', 'aligned goal controls and 10px spinner', 'goal pause/resume fixture', 'themed separators', 'single-line repository labels keep row heights and control space', 'pins preserve position and survive age/history filtering', 'simultaneous activity and stop/interrupt', 'compaction item completion and large tool results retain sidebar spinner with expired hook', 'newer interrupt clears cached working transcript'],
      scope: 'Real isolated VS Code; fixture URI handler and synthetic hook events. Native-menu context data and command dispatch exercised with synthetic mouse/keyboard events; picker choices supplied by fixture. Native overlay appearance is not inspected. No authenticated Codex conversation.' };
    result.verified.push('fresh free setup without trial records', 'expired, active and malformed legacy records cannot block chats or host actions', 'legacy records and saved organisation remain unchanged');
    result.verified.push('completion, blocking input and acknowledged async questions reach notification delivery once');
    result.verified.push('structured replies cancel pending question channels through runtime overlay; answered-before-refresh prompts stay quiet');
    result.verified.push('Clear Question Indicator context visibility and command dispatch; dismissal cancels queued channels without transcript writes; replay stays cleared and new requests still appear');
    result.verified.push('blocking questions stop goal animation; async questions overlay a stationary mark on a rotating ring; partial answers preserve remaining questions; opening a chat does not clear its question badge');
    result.verified.push('legacy notification preferences migrate and clearing overrides restores four new policy defaults');
    result.verified.push('routing enablement and disablement work with obsolete licence state');
    result.verified.push('layout menu selects each fixed presentation live; width still adapts, cancellation preserves settings and Auto resumes height selection');
    await vscode.workspace.getConfiguration('codexNavigator').update('chatLayout', 'columns', vscode.ConfigurationTarget.Global);
    fs.writeFileSync(path.join(root, 'result-initial.json'), JSON.stringify(result, null, 2));
  } catch (error) {
    fs.writeFileSync(path.join(root, 'failure.txt'), error.stack || String(error)); throw error;
  }
};
