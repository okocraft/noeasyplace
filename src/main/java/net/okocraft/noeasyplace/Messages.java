package net.okocraft.noeasyplace;

import dev.siroshun.mcmsgdef.DefaultMessageDefiner;
import dev.siroshun.mcmsgdef.MessageKey;
import org.jetbrains.annotations.Contract;
import org.jetbrains.annotations.NotNull;
import org.jetbrains.annotations.UnmodifiableView;

import java.util.Map;

final class Messages {

    private static final DefaultMessageDefiner DEFINER = DefaultMessageDefiner.create();

    static final MessageKey EASYPLACE_UNAVAILABLE = DEFINER.define(
            "noeasyplace.error.easyplace-unavailable",
            "<red>Placing blocks with easyplace mode is not available.</red>"
    );

    @Contract(pure = true)
    static @NotNull @UnmodifiableView Map<String, String> defaultMessages() {
        return DEFINER.getCollectedMessages();
    }

    private Messages() {
        throw new UnsupportedOperationException();
    }
}
