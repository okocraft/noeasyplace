package net.okocraft.noeasyplace;

import dev.siroshun.mcmsgdef.directory.DirectorySource;
import dev.siroshun.mcmsgdef.directory.MessageProcessors;
import dev.siroshun.mcmsgdef.file.PropertiesFile;
import net.kyori.adventure.key.Key;
import net.kyori.adventure.translation.GlobalTranslator;
import net.kyori.adventure.translation.Translator;
import org.bukkit.plugin.java.JavaPlugin;
import org.jetbrains.annotations.NotNull;
import org.jetbrains.annotations.Nullable;

import java.io.IOException;
import java.io.InputStream;
import java.util.Locale;
import java.util.Map;
import java.util.logging.Level;

public class Main extends JavaPlugin {

    private static final Key LANGUAGE_KEY = Key.key("noeasyplace", "languages");

    private Translator messageSource;

    @Override
    public void onEnable() {
        try {
            this.messageSource = DirectorySource.propertiesFiles(this.getDataPath().resolve("languages"))
                    .defaultLocale(Locale.ENGLISH, Locale.JAPANESE)
                    .primaryLocale(Locale.ENGLISH)
                    .messageProcessor(MessageProcessors.appendMissingMessagesToPropertiesFile(this::loadDefaultMessages))
                    .loadAsMiniMessageTranslationStore(LANGUAGE_KEY);
        } catch (IOException e) {
            this.getLogger().log(Level.SEVERE, "Could not load languages", e);
            this.getServer().getPluginManager().disablePlugin(this);
            return;
        }

        GlobalTranslator.translator().addSource(this.messageSource);
        this.getServer().getPluginManager().registerEvents(new PlayerListener(), this);
    }

    @Override
    public void onDisable() {
        if (this.messageSource != null) {
            GlobalTranslator.translator().removeSource(this.messageSource);
            this.messageSource = null;
        }
    }

    private @Nullable Map<String, String> loadDefaultMessages(@NotNull Locale locale) throws IOException {
        if (locale.equals(Locale.ENGLISH)) {
            return Messages.defaultMessages();
        }

        try (InputStream input = this.getResource("languages/" + locale + ".properties")) {
            return input != null ? PropertiesFile.load(input) : null;
        }
    }
}
