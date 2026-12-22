package uk.bmsupport.player;

/** Pure colour maths shared by native menus, guide painting and playback controls. */
final class ThemePalette {
    static final int BACKGROUND = 0xFF0B1220, SURFACE = 0xFF16213A, RAISED = 0xFF1C2A48,
            BORDER = 0xFF24324F, ACCENT = 0xFFE11D48, TRACK = 0xFF334155;
    static volatile Palette current = from(null);
    private ThemePalette() {}
    static final class Palette {
        final int background, surface, raised, border, accent, accentForeground, track, muted;
        Palette(int bg, int s, int r, int b, int a, int f, int t) { background=bg; surface=s; raised=r; border=b; accent=a; accentForeground=f; track=t;
            int m=0xFF94A3B8;for(int n=1;contrast(m,s)<4.5 || contrast(m,r)<4.5;n++){m=mix(0xFF94A3B8,0xFFFFFFFF,n/100.0);if(n==100)break;}muted=m;
        }
    }
    static Palette from(String hex) {
        if (hex == null || !hex.matches("#[0-9A-Fa-f]{6}")) return new Palette(BACKGROUND, SURFACE, RAISED, BORDER, ACCENT, 0xFFFFFFFF, TRACK);
        int colour = 0xFF000000 | Integer.parseInt(hex.substring(1), 16);
        int background=mix(0xFF101219,colour,.22), surface=mix(0xFF1B1D23,colour,.24), raised=mix(0xFF252730,colour,.26), accent=colour;
        for(int n=1; contrast(accent,surface)<3 || contrast(accent,raised)<3; n++) { accent=mix(colour,0xFFFFFFFF,n/100.0); if(n==100)break; }
        int text=contrast(accent,0xFFFFFFFF)>=contrast(accent,BACKGROUND)?0xFFFFFFFF:BACKGROUND;
        return new Palette(background,surface,raised,mix(0xFF33363E,colour,.30),accent,text,mix(0xFF434650,colour,.30));
    }
    static int mix(int a,int b,double t) {
        int result=0xFF000000;
        for(int shift:new int[]{16,8,0}) result |= (int)Math.round(((a>>shift)&255)+(((b>>shift)&255)-((a>>shift)&255))*t)<<shift;
        return result;
    }
    static double luminance(int c) {
        double sum=0; int[] shifts={16,8,0}; double[] weights={.2126,.7152,.0722};
        for(int i=0;i<3;i++){double v=((c>>shifts[i])&255)/255.0;sum+=(v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4))*weights[i];}return sum;
    }
    static double contrast(int a,int b) {double x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
    static int background(){return current.background;}
    static int surface(){return current.surface;}
    static int muted(){return current.muted;}
    static int accent(){return current.accent;}
    static int textAccent(){int original=current.accent, colour=original;for(int n=1;contrast(colour,current.surface)<4.5 || contrast(colour,current.raised)<4.5;n++){colour=mix(original,0xFFFFFFFF,n/100.0);if(n==100)break;}return colour;}
    /** Decorative surfaces only; warning, success and artwork colours are not remapped. */
    static int colour(int original) {
        int rgb=original|0xFF000000, replacement=rgb;
        switch(rgb){
            case BACKGROUND: replacement=current.background;break;
            case SURFACE: replacement=current.surface;break;
            case RAISED: case 0xFF1E2C4D: case 0xFF24345A: replacement=current.raised;break;
            case 0xFF1A2742: case 0xFF0F1A30: replacement=current.surface;break;
            case BORDER: replacement=current.border;break;
            case TRACK: replacement=current.track;break;
            case ACCENT: replacement=current.accent;break;
            default: break;
        }
        return (original&0xFF000000)|(replacement&0xFFFFFF);
    }
}
